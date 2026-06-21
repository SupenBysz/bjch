'use strict';

const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  createConversationArchiveRuntime: createConversationArchiveRuntimeBase
} = require('../dist/conversation-archive-runtime.js');
const {
  buildConversationArchiveDatabasePath
} = require('../dist/conversation-archive-schema.js');
const {
  createMessageDisplayTranslationResolver
} = require('../dist/message-display-translation-resolver.js');
const {
  setDesktopPerformanceObserver,
  setDesktopPerformanceDiagnosticsEnabled
} = require('../dist/diagnostics/performance.js');
const {
  createArchiveRuntimeTracker,
  patchFsPromisesRmForArchiveRuntimeCleanup
} = require('./conversation-archive-test-utils.js');

const archiveRuntimeTracker = createArchiveRuntimeTracker();
patchFsPromisesRmForArchiveRuntimeCleanup(fsp, archiveRuntimeTracker);
const createConversationArchiveRuntime = archiveRuntimeTracker.wrap(createConversationArchiveRuntimeBase);

async function createTempUserDataPath() {
  return await fsp.mkdtemp(path.join(os.tmpdir(), 'kt4-message-display-'));
}

function createTranslationResult(request, translatedText) {
  return {
    requestId: request.requestId,
    translatedText,
    detectedSourceLang: request.sourceLang === 'auto' ? 'en' : request.sourceLang,
    confidence: 0.9,
    contextUsed: (request.contextMessages?.length ?? 0) > 0,
    usage: {
      sourceCharCount: request.text.length,
      resultCharCount: translatedText.length,
      billableCharCount: 0,
      provider: 'google-local',
      mode: request.mode,
      latencyMs: 1,
      success: true
    }
  };
}

function createVoiceTranslationResult(request, transcript, translatedText) {
  return {
    requestId: request.requestId,
    status: 'completed',
    transcript,
    translatedText,
    detectedSourceLang: request.sourceLang || 'auto',
    targetLang: request.targetLang,
    usage: {
      sourceCharCount: transcript.length,
      resultCharCount: translatedText.length,
      billableCharCount: transcript.length,
      provider: 'ai-context',
      mode: 'speech_translate',
      latencyMs: 1,
      success: true
    }
  };
}

function createVoiceAttachment(messageId = 'voice-message-1') {
  return {
    assetLocalId: `voice-asset-${messageId}`,
    messageId,
    kind: 'audio',
    mimeType: 'audio/ogg',
    fileName: `${messageId}.ogg`,
    sizeBytes: 128,
    sha256: `voice-sha-${messageId}`,
    sourceUrl: 'data:audio/ogg;base64,T2dnUw==',
    sortOrder: 0
  };
}

test('message display resolver keeps media attachment filenames as source original before translation', async () => {
  const translateCalls = [];
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      findReusableTranslation: async () => null,
      queryConversationAttachments: async () => ({ items: [], total: 0 })
    },
    appendEvent: async () => {
      throw new Error('appendEvent should not be called for media filename skips');
    },
    provider: 'google-local',
    translate: async (request) => {
      translateCalls.push(request);
      return createTranslationResult(request, '不应翻译');
    }
  });

  const result = await resolver.resolve({
    platform: 'whatsapp',
    viewId: 'media-filename-view',
    accountId: 'media-filename-account',
    occurredAt: '2026-06-09T15:30:00.000Z',
    conversationId: 'media-filename-conversation',
    targetLang: 'zh-CN',
    mode: 'translate',
    items: [
      {
        messageId: 'telegram-media-filename',
        direction: 'incoming',
        observedText: 'tg_image_2859813530.png'
      },
      {
        messageId: 'whatsapp-image-filename-with-sender',
        direction: 'incoming',
        observedText: 'Alice: IMG-20260609-WA0001.jpg'
      },
      {
        messageId: 'whatsapp-video-filename',
        direction: 'incoming',
        observedText: 'WhatsApp Video 2026-06-09 at 20.18.00.mp4'
      }
    ]
  }, { awaitQueued: true });

  assert.equal(translateCalls.length, 0);
  assert.equal(result.summary.readyCount, 3);
  assert.equal(result.summary.skippedCount, 0);
  assert.equal(result.summary.pendingCount, 0);
  assert.deepEqual(result.items.map((item) => item.status), ['ready', 'ready', 'ready']);
  assert.deepEqual(result.items.map((item) => item.displayText), [
    'tg_image_2859813530.png',
    'Alice: IMG-20260609-WA0001.jpg',
    'WhatsApp Video 2026-06-09 at 20.18.00.mp4'
  ]);
  assert.deepEqual(result.items.map((item) => item.reasonCode), [
    'source_original_file_name',
    'source_original_file_name',
    'source_original_file_name'
  ]);
});

test('message display resolver queues incoming translations and reuses persisted display rows', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'incoming-display-source-1',
      conversationId: 'conversation-display-resolver-1',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'incoming-message-1',
      seq: 1,
      occurredAt: '2026-04-12T01:00:00.000Z',
      payload: {
        text: 'hello customer',
        sourceLangDetected: 'en'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      maxConcurrency: 1,
      now: () => '2026-04-12T01:00:01.000Z',
      nextSeq: () => 100,
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '你好，客户');
      }
    });

    const first = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T01:00:01.000Z',
      conversationId: 'conversation-display-resolver-1',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-message-1',
          direction: 'incoming',
          observedText: 'hello customer'
        }
      ]
    });

    assert.equal(first.summary.pendingCount, 1);
    assert.equal(first.items[0].status, 'pending');
    assert.equal(first.items[0].reasonCode, 'translation_queued');
    await resolver.waitForIdle();
    assert.equal(translateCalls.length, 1);
    assert.equal(translateCalls[0].text, 'hello customer');

    const db = new DatabaseSync(databasePath);
    try {
      const row = db.prepare(`
        SELECT purpose, source_text, translated_text
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-resolver-1', 'incoming-message-1');
      assert.deepEqual({ ...row }, {
        purpose: 'message_display',
        source_text: 'hello customer',
        translated_text: '你好，客户'
      });
    } finally {
      db.close();
    }

    const second = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T01:00:02.000Z',
      conversationId: 'conversation-display-resolver-1',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-message-1',
          direction: 'incoming',
          observedText: 'hello customer'
        }
      ]
    });

    assert.equal(second.summary.readyCount, 1);
    assert.equal(second.summary.cachedCount, 1);
    assert.equal(second.items[0].status, 'ready');
    assert.equal(second.items[0].displayText, '你好，客户');
    assert.equal(second.items[0].reasonCode, 'cached_message_display');
    assert.equal(translateCalls.length, 1);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver stops queued batch after auth session expires', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    for (let index = 0; index < 3; index += 1) {
      await runtime.append({
        eventId: `incoming-display-auth-expired-${index}`,
        conversationId: 'conversation-display-auth-expired',
        platform: 'telegram',
        accountId: 'instance-display-resolver',
        eventType: 'message.incoming',
        direction: 'incoming',
        messageId: `incoming-message-auth-expired-${index}`,
        seq: index + 1,
        occurredAt: '2026-04-15T14:00:00.000Z',
        payload: {
          text: `auth expired source ${index}`,
          sourceLangDetected: 'en'
        }
      });
    }

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      maxConcurrency: 1,
      translate: async (request) => {
        translateCalls.push(request);
        throw new Error('auth_session_expired');
      }
    });

    const result = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-15T14:00:01.000Z',
      conversationId: 'conversation-display-auth-expired',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: Array.from({ length: 3 }, (_, index) => ({
        messageId: `incoming-message-auth-expired-${index}`,
        direction: 'incoming',
        observedText: `auth expired source ${index}`
      }))
    }, { awaitQueued: true });

    assert.equal(translateCalls.length, 1);
    assert.equal(result.summary.failedCount, 3);
    assert.deepEqual(result.items.map((item) => item.reasonCode), [
      'auth_session_expired',
      'auth_session_expired',
      'auth_session_expired'
    ]);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver keeps unlimited concurrency for non-auth pending batches', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const messageCount = 6;
  const translateCalls = [];
  let activeCount = 0;
  let peakActiveCount = 0;
  let releaseTranslation = () => {};
  const translationGate = new Promise((resolve) => {
    releaseTranslation = resolve;
  });

  try {
    await runtime.init();
    await runtime.open(userId);
    for (let index = 0; index < messageCount; index += 1) {
      await runtime.append({
        eventId: `incoming-display-auth-circuit-unlimited-${index}`,
        conversationId: 'conversation-display-auth-circuit-unlimited',
        platform: 'telegram',
        accountId: 'instance-display-resolver',
        eventType: 'message.incoming',
        direction: 'incoming',
        messageId: `incoming-message-auth-circuit-unlimited-${index}`,
        seq: index + 1,
        occurredAt: '2026-04-15T14:05:00.000Z',
        payload: {
          text: `unlimited auth circuit source ${index}`,
          sourceLangDetected: 'en'
        }
      });
    }

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      maxConcurrency: 0,
      translate: async (request) => {
        translateCalls.push(request);
        activeCount += 1;
        peakActiveCount = Math.max(peakActiveCount, activeCount);
        try {
          await translationGate;
          return createTranslationResult(request, `译文 ${request.text}`);
        } finally {
          activeCount -= 1;
        }
      }
    });

    const resolvePromise = resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-15T14:05:01.000Z',
      conversationId: 'conversation-display-auth-circuit-unlimited',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: Array.from({ length: messageCount }, (_, index) => ({
        messageId: `incoming-message-auth-circuit-unlimited-${index}`,
        direction: 'incoming',
        observedText: `unlimited auth circuit source ${index}`
      }))
    }, { awaitQueued: true });

    const deadline = Date.now() + 1000;
    while (translateCalls.length < messageCount && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    assert.equal(translateCalls.length, messageCount);
    assert.equal(peakActiveCount, messageCount);

    releaseTranslation();
    const result = await resolvePromise;
    assert.equal(result.summary.readyCount, messageCount);
    assert.equal(activeCount, 0);
  } finally {
    releaseTranslation();
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver can run display translations without a concurrency cap', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const messageCount = 6;
  const translateCalls = [];
  let activeCount = 0;
  let peakActiveCount = 0;
  let releaseTranslation = () => {};
  const translationGate = new Promise((resolve) => {
    releaseTranslation = resolve;
  });

  try {
    await runtime.init();
    await runtime.open(userId);
    for (let index = 0; index < messageCount; index += 1) {
      await runtime.append({
        eventId: `incoming-display-source-unlimited-${index}`,
        conversationId: 'conversation-display-resolver-unlimited',
        platform: 'telegram',
        accountId: 'instance-display-resolver',
        eventType: 'message.incoming',
        direction: 'incoming',
        messageId: `incoming-message-unlimited-${index}`,
        seq: index + 1,
        occurredAt: '2026-04-12T01:05:00.000Z',
        payload: {
          text: `hello customer ${index}`,
          sourceLangDetected: 'en'
        }
      });
    }

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      maxConcurrency: 0,
      now: () => '2026-04-12T01:05:01.000Z',
      nextSeq: () => 150,
      translate: async (request) => {
        translateCalls.push(request);
        activeCount += 1;
        peakActiveCount = Math.max(peakActiveCount, activeCount);
        try {
          await translationGate;
          return createTranslationResult(request, `译文 ${request.text}`);
        } finally {
          activeCount -= 1;
        }
      }
    });

    const result = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T01:05:01.000Z',
      conversationId: 'conversation-display-resolver-unlimited',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: Array.from({ length: messageCount }, (_, index) => ({
        messageId: `incoming-message-unlimited-${index}`,
        direction: 'incoming',
        observedText: `hello customer ${index}`
      }))
    });

    assert.equal(result.summary.pendingCount, messageCount);
    assert.equal(translateCalls.length, messageCount);
    assert.equal(peakActiveCount, messageCount);

    releaseTranslation();
    await resolver.waitForIdle();
    assert.equal(activeCount, 0);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver forceRefresh bypasses cached display translation', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'incoming-display-source-force-refresh-1',
      conversationId: 'conversation-display-force-refresh',
      platform: 'whatsapp',
      accountId: 'instance-display-resolver',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'incoming-message-force-refresh-1',
      seq: 1,
      occurredAt: '2026-04-15T01:00:00.000Z',
      payload: {
        text: 'hello force refresh',
        sourceLangDetected: 'en'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      now: () => '2026-04-15T01:00:01.000Z',
      nextSeq: (() => {
        let seq = 200;
        return () => {
          seq += 1;
          return seq;
        };
      })(),
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(
          request,
          translateCalls.length === 1 ? '第一次译文' : '第二次译文'
        );
      }
    });

    const first = await resolver.resolve({
      platform: 'whatsapp',
      viewId: 'whatsapp-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-15T01:00:01.000Z',
      conversationId: 'conversation-display-force-refresh',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-message-force-refresh-1',
          direction: 'incoming',
          observedText: 'hello force refresh'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(first.items[0].status, 'ready');
    assert.equal(first.items[0].displayText, '第一次译文');
    assert.equal(translateCalls.length, 1);

    const second = await resolver.resolve({
      platform: 'whatsapp',
      viewId: 'whatsapp-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-15T01:00:02.000Z',
      conversationId: 'conversation-display-force-refresh',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-message-force-refresh-1',
          direction: 'incoming',
          observedText: 'hello force refresh',
          forceRefresh: true
        }
      ]
    }, { awaitQueued: true });

    assert.equal(second.items[0].status, 'ready');
    assert.equal(second.items[0].displayText, '第二次译文');
    assert.equal(second.items[0].reasonCode, 'translated_message_display');
    assert.equal(translateCalls.length, 2);
    assert.notEqual(second.items[0].translationId, first.items[0].translationId);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver returns cached voice display translation without queuing', async () => {
  const attachment = createVoiceAttachment('voice-cached-1');
  const translateVoiceCalls = [];
  const findReusableCalls = [];
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      queryConversationAttachments: async () => [attachment],
      findReusableTranslation: async (input) => {
        findReusableCalls.push(input);
        return {
          translationId: 'voice-cached-translation-1',
          requestId: 'voice-cached-request-1',
          platform: input.platform,
          accountId: input.accountId,
          conversationId: input.conversationId,
          messageId: input.messageId,
          sourceText: 'Nice to meet you. Nice to meet you.',
          sourceLang: 'en',
          targetLang: 'zh-cn',
          translatedText: '很高兴认识你。',
          provider: 'ai-context',
          mode: 'speech_translate',
          translationPurpose: 'message_display',
          contextDigest: null,
          createdAt: '2026-06-20T10:00:00.000Z',
          reuseKey: {
            platform: input.platform,
            accountId: input.accountId,
            conversationId: input.conversationId,
            messageId: input.messageId,
            sourceTextHash: 'voice-cached-source-hash',
            targetLang: 'zh-cn',
            mode: 'speech_translate'
          }
        };
      }
    },
    appendEvent: async () => {
      throw new Error('cached voice display translation should not append events');
    },
    translate: async () => {
      throw new Error('voice display translation should not call text translate');
    },
    translateVoice: async (request) => {
      translateVoiceCalls.push(request);
      throw new Error('cached voice display translation should not call voice gateway');
    },
    provider: 'google-local'
  });

  const result = await resolver.resolve({
    platform: 'whatsapp',
    viewId: 'whatsapp-voice-cache-view',
    accountId: 'whatsapp-voice-cache-account',
    occurredAt: '2026-06-20T10:00:01.000Z',
    conversationId: 'whatsapp:107306117251088@lid',
    targetLang: 'zh-CN',
    mode: 'translate',
    items: [
      {
        messageId: 'voice-cached-1',
        direction: 'incoming',
        observedText: 'voice message'
      }
    ]
  });

  assert.equal(result.summary.readyCount, 1);
  assert.equal(result.summary.pendingCount, 0);
  assert.equal(result.items[0].status, 'ready');
  assert.equal(result.items[0].displayText, '很高兴认识你。');
  assert.equal(result.items[0].sourceText, 'Nice to meet you. Nice to meet you.');
  assert.equal(result.items[0].targetLang, 'zh-CN');
  assert.equal(result.items[0].reasonCode, 'cached_voice_message_display');
  assert.equal(translateVoiceCalls.length, 0);
  assert.equal(findReusableCalls.length, 1);
  assert.equal(findReusableCalls[0].mode, 'speech_translate');
  assert.equal(findReusableCalls[0].translationPurpose, 'message_display');
});

test('message display resolver exposes completed voice background result on next resolve', async () => {
  const attachment = createVoiceAttachment('voice-background-1');
  const translateVoiceCalls = [];
  const appendEvents = [];
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      queryConversationAttachments: async () => [attachment],
      findReusableTranslation: async () => null
    },
    appendEvent: async (event) => {
      appendEvents.push(event);
    },
    translate: async () => {
      throw new Error('voice display translation should not call text translate');
    },
    translateVoice: async (request) => {
      translateVoiceCalls.push(request);
      return createVoiceTranslationResult(request, 'hello voice', '语音你好');
    },
    provider: 'google-local'
  });

  const request = {
    platform: 'whatsapp',
    viewId: 'whatsapp-voice-background-view',
    accountId: 'whatsapp-voice-background-account',
    occurredAt: '2026-06-20T10:05:01.000Z',
    conversationId: 'whatsapp:voice-background',
    targetLang: 'zh-CN',
    mode: 'translate',
    items: [
      {
        messageId: 'voice-background-1',
        direction: 'incoming',
        observedText: 'voice message'
      }
    ]
  };

  const first = await resolver.resolve(request);
  assert.equal(first.items[0].status, 'pending');
  assert.equal(first.items[0].reasonCode, 'voice_translation_queued');

  await resolver.waitForIdle();
  assert.equal(translateVoiceCalls.length, 1);
  assert.equal(appendEvents.length, 1);

  const second = await resolver.resolve({
    ...request,
    occurredAt: '2026-06-20T10:05:02.000Z'
  });

  assert.equal(second.summary.readyCount, 1);
  assert.equal(second.summary.pendingCount, 0);
  assert.equal(second.items[0].status, 'ready');
  assert.equal(second.items[0].displayText, '语音你好');
  assert.equal(second.items[0].sourceText, 'hello voice');
  assert.equal(second.items[0].reasonCode, 'translated_voice_message_display');
  assert.equal(translateVoiceCalls.length, 1);
});

test('message display resolver caches failed voice translation and lets forceRefresh retry', async () => {
  const attachment = createVoiceAttachment('voice-failed-1');
  const translateVoiceCalls = [];
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      queryConversationAttachments: async () => [attachment],
      findReusableTranslation: async () => null
    },
    appendEvent: async () => {
      throw new Error('failed voice display translation should not append events');
    },
    translate: async () => {
      throw new Error('voice display translation should not call text translate');
    },
    translateVoice: async (request) => {
      translateVoiceCalls.push(request);
      throw new Error('voice gateway unavailable');
    },
    provider: 'google-local',
    logger: { warn: () => {} }
  });

  const baseRequest = {
    platform: 'whatsapp',
    viewId: 'whatsapp-voice-failed-view',
    accountId: 'whatsapp-voice-failed-account',
    occurredAt: '2026-06-20T10:10:01.000Z',
    conversationId: 'whatsapp:voice-failed',
    targetLang: 'zh-CN',
    mode: 'translate',
    items: [
      {
        messageId: 'voice-failed-1',
        direction: 'incoming',
        observedText: 'voice message'
      }
    ]
  };

  const first = await resolver.resolve(baseRequest);
  assert.equal(first.items[0].status, 'pending');
  assert.equal(first.items[0].reasonCode, 'voice_translation_queued');
  await resolver.waitForIdle();
  assert.equal(translateVoiceCalls.length, 1);

  const second = await resolver.resolve({
    ...baseRequest,
    occurredAt: '2026-06-20T10:10:02.000Z'
  });
  assert.equal(second.items[0].status, 'failed');
  assert.equal(second.items[0].reasonCode, 'voice_translation_failed');
  assert.equal(translateVoiceCalls.length, 1);

  const third = await resolver.resolve({
    ...baseRequest,
    occurredAt: '2026-06-20T10:10:03.000Z',
    items: [
      {
        messageId: 'voice-failed-1',
        direction: 'incoming',
        observedText: 'voice message',
        forceRefresh: true
      }
    ]
  });
  assert.equal(third.items[0].status, 'pending');
  assert.equal(third.items[0].reasonCode, 'voice_translation_queued');
  await resolver.waitForIdle();
  assert.equal(translateVoiceCalls.length, 2);
});

test('message display resolver skips incoming text already in the display target language', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'incoming-display-source-zh-1',
      conversationId: 'conversation-display-resolver-zh-skip',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'incoming-message-zh-1',
      seq: 1,
      occurredAt: '2026-04-12T01:10:00.000Z',
      payload: {
        text: 'Claude Code MCP 配置文件位置在 ~/.claude.json，我找不到英文了',
        sourceLangDetected: 'zh-CN'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '不应该调用');
      }
    });

    const result = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T01:10:01.000Z',
      conversationId: 'conversation-display-resolver-zh-skip',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-message-zh-1',
          direction: 'incoming',
          observedText: 'Claude Code MCP 配置文件位置在 ~/.claude.json，我找不到英文了'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(result.summary.skippedCount, 1);
    assert.equal(result.items[0].status, 'skipped');
    assert.equal(result.items[0].reasonCode, 'same_language_or_same_text');
    assert.equal(translateCalls.length, 0);

    const db = new DatabaseSync(databasePath);
    try {
      const row = db.prepare(`
        SELECT COUNT(*) AS count
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-resolver-zh-skip', 'incoming-message-zh-1');
      assert.equal(row.count, 0);
    } finally {
      db.close();
    }
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver does not skip incoming Japanese text with stale Chinese source language', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'incoming-display-source-stale-zh-1',
      conversationId: 'conversation-display-resolver-stale-zh-source',
      platform: 'whatsapp',
      accountId: 'instance-display-resolver',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'incoming-message-stale-zh-1',
      seq: 1,
      occurredAt: '2026-04-12T01:15:00.000Z',
      payload: {
        text: '何してるの。',
        sourceLangDetected: 'zh-CN'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '你在做什么。');
      }
    });

    const result = await resolver.resolve(
      {
        platform: 'whatsapp',
        viewId: 'whatsapp-view-1',
        accountId: 'instance-display-resolver',
        occurredAt: '2026-04-12T01:15:01.000Z',
        conversationId: 'conversation-display-resolver-stale-zh-source',
        targetLang: 'zh-CN',
        mode: 'translate',
        items: [
          {
            messageId: 'incoming-message-stale-zh-1',
            direction: 'incoming',
            observedText: '何してるの。'
          }
        ]
      },
      { awaitQueued: true }
    );

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].displayText, '你在做什么。');
    assert.equal(result.items[0].reasonCode, 'translated_message_display');
    assert.equal(translateCalls.length, 1);
    assert.equal(translateCalls[0].text, '何してるの。');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver skips provider results that equal the source text', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'incoming-display-source-same-1',
      conversationId: 'conversation-display-resolver-same-skip',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'incoming-message-same-1',
      seq: 1,
      occurredAt: '2026-04-12T01:20:00.000Z',
      payload: {
        text: 'hello customer',
        sourceLangDetected: 'en'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, 'hello customer');
      }
    });

    const result = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T01:20:01.000Z',
      conversationId: 'conversation-display-resolver-same-skip',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-message-same-1',
          direction: 'incoming',
          observedText: 'hello customer'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(result.summary.skippedCount, 1);
    assert.equal(result.items[0].status, 'skipped');
    assert.equal(result.items[0].reasonCode, 'same_language_or_same_text');
    assert.equal(translateCalls.length, 1);

    const second = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T01:20:02.000Z',
      conversationId: 'conversation-display-resolver-same-skip',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-message-same-1',
          direction: 'incoming',
          observedText: 'hello customer'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(second.summary.skippedCount, 1);
    assert.equal(second.items[0].status, 'skipped');
    assert.equal(second.items[0].reasonCode, 'same_language_or_same_text');
    assert.equal(translateCalls.length, 1);

    const db = new DatabaseSync(databasePath);
    try {
      const row = db.prepare(`
        SELECT COUNT(*) AS count
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-resolver-same-skip', 'incoming-message-same-1');
      assert.equal(row.count, 0);
    } finally {
      db.close();
    }
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver reuses latest archived translation before live display translation', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'incoming-latest-display-source-1',
      conversationId: 'conversation-display-latest-fallback',
      platform: 'whatsapp',
      accountId: 'instance-display-resolver',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'incoming-latest-display-1',
      seq: 1,
      occurredAt: '2026-04-16T01:00:00.000Z',
      payload: {
        text: 'Ouyang',
        sourceLangDetected: 'en'
      }
    });
    await runtime.append({
      eventId: 'incoming-latest-display-translation-1',
      conversationId: 'conversation-display-latest-fallback',
      platform: 'whatsapp',
      accountId: 'instance-display-resolver',
      eventType: 'translation.completed',
      messageId: 'incoming-latest-display-1',
      seq: 2,
      occurredAt: '2026-04-16T01:00:01.000Z',
      payload: {
        requestId: 'latest-display-request-1',
        text: 'Ouyang',
        sourceLang: 'en',
        targetLang: 'zh-CN',
        translatedText: '欧阳',
        provider: 'ai-context',
        mode: 'translate_with_context',
        translationPurpose: 'gap_fill',
        billableCharCount: 0,
        contextDigest: 'gap-fill:test'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '不应该调用');
      }
    });

    const result = await resolver.resolve({
      platform: 'whatsapp',
      viewId: 'whatsapp-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-16T01:00:02.000Z',
      conversationId: 'conversation-display-latest-fallback',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-latest-display-1',
          direction: 'incoming',
          observedText: 'Ouyang'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.summary.cachedCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '欧阳');
    assert.equal(result.items[0].provider, 'message_latest');
    assert.equal(result.items[0].reasonCode, 'cached_latest_translation');
    assert.equal(translateCalls.length, 0);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver reuses gap fill translation when latest fields are unavailable', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'incoming-gap-fill-display-source-1',
      conversationId: 'conversation-display-gap-fill-fallback',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'incoming-gap-fill-display-1',
      seq: 1,
      occurredAt: '2026-04-16T01:10:00.000Z',
      payload: {
        text: 'space',
        sourceLangDetected: 'en'
      }
    });
    await runtime.append({
      eventId: 'incoming-gap-fill-display-translation-1',
      conversationId: 'conversation-display-gap-fill-fallback',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'translation.completed',
      messageId: 'incoming-gap-fill-display-1',
      seq: 2,
      occurredAt: '2026-04-16T01:10:01.000Z',
      payload: {
        requestId: 'gap-fill-display-request-1',
        text: 'space',
        sourceLang: 'en',
        targetLang: 'zh-CN',
        translatedText: '空间',
        provider: 'google-local',
        mode: 'translate',
        translationPurpose: 'gap_fill',
        billableCharCount: 0,
        contextDigest: 'gap-fill:test'
      }
    });

    const db = new DatabaseSync(databasePath);
    try {
      db.prepare(`
        UPDATE conversation_message
        SET translated_text_latest = NULL,
            translated_target_lang_latest = NULL
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).run(userId, 'conversation-display-gap-fill-fallback', 'incoming-gap-fill-display-1');
    } finally {
      db.close();
    }

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '不应该调用');
      }
    });

    const result = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-16T01:10:02.000Z',
      conversationId: 'conversation-display-gap-fill-fallback',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'incoming-gap-fill-display-1',
          direction: 'incoming',
          observedText: 'space'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.summary.cachedCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '空间');
    assert.equal(result.items[0].provider, 'google-local');
    assert.equal(result.items[0].reasonCode, 'cached_gap_fill_translation');
    assert.equal(translateCalls.length, 0);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver prefers outgoing archived source text without translating', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-source-1',
      conversationId: 'conversation-display-resolver-2',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-message-1',
      clientMessageId: 'outgoing-client-1',
      seq: 1,
      occurredAt: '2026-04-12T02:00:00.000Z',
      payload: {
        sourceText: '测试测试测试',
        deliveredText: 'test test test',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '不应该调用');
      }
    });

    const result = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T02:00:01.000Z',
      conversationId: 'conversation-display-resolver-2',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'outgoing-message-1',
          clientMessageId: 'outgoing-client-1',
          direction: 'outgoing',
          observedText: 'test test test'
        }
      ]
    });

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '测试测试测试');
    assert.equal(result.items[0].provider, 'archive-source');
    assert.equal(result.items[0].reasonCode, 'archived_outgoing_source');
    assert.equal(translateCalls.length, 0);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver translates archived outgoing source when display target changes', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-source-target-change-1',
      conversationId: 'conversation-display-resolver-target-change',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-message-target-change-1',
      clientMessageId: 'outgoing-client-target-change-1',
      seq: 1,
      occurredAt: '2026-04-12T02:10:00.000Z',
      payload: {
        sourceText: '测试测试测试',
        deliveredText: 'test test test',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, 'テストテストテスト');
      }
    });

    const result = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T02:10:01.000Z',
      conversationId: 'conversation-display-resolver-target-change',
      targetLang: 'ja-JP',
      mode: 'translate',
      items: [
        {
          messageId: 'outgoing-message-target-change-1',
          clientMessageId: 'outgoing-client-target-change-1',
          direction: 'outgoing',
          observedText: 'test test test'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, 'テストテストテスト');
    assert.equal(result.items[0].provider, 'google-local');
    assert.equal(result.items[0].reasonCode, 'translated_message_display');
    assert.equal(translateCalls.length, 1);
    assert.equal(translateCalls[0].text, '测试测试测试');
    assert.equal(translateCalls[0].targetLang, 'ja-JP');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});


test('message display resolver uses runtime outgoing source metadata before archive catches up', async () => {
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      findReusableTranslation: async () => null
    },
    appendEvent: async () => {},
    translate: async () => {
      throw new Error('runtime outgoing source should not request translation');
    },
    provider: 'google-local',
    now: () => '2026-01-01T00:00:00.000Z'
  });

  const result = await resolver.resolve({
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'acct-1',
    conversationId: 'conv-1',
    occurredAt: '2026-01-01T00:00:00.000Z',
    targetLang: 'zh-CN',
    items: [{
      messageId: 'msg-1',
      clientMessageId: 'client-1',
      direction: 'outgoing',
      observedText: 'Hello, I can help you now.',
      sourceText: '你好，我现在可以帮你。',
      deliveredText: 'Hello, I can help you now.',
      detectedSourceLang: 'zh-hans-cn',
      targetLang: 'en-us',
      translationId: 'preview:runtime-source'
    }]
  }, { awaitQueued: true });

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].status, 'ready');
  assert.equal(result.items[0].displayText, '你好，我现在可以帮你。');
  assert.equal(result.items[0].provider, 'runtime-source');
  assert.equal(result.items[0].reasonCode, 'runtime_outgoing_source');
});

test('message display resolver translates runtime outgoing source when display target changes', async () => {
  const translateCalls = [];
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      findReusableTranslation: async () => null
    },
    appendEvent: async () => {},
    translate: async (request) => {
      translateCalls.push(request);
      return createTranslationResult(request, 'こんにちは、今お手伝いできます。');
    },
    provider: 'google-local',
    now: () => '2026-01-01T00:00:00.000Z'
  });

  const result = await resolver.resolve({
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'acct-1',
    conversationId: 'conv-1',
    occurredAt: '2026-01-01T00:00:00.000Z',
    targetLang: 'ja-JP',
    items: [{
      messageId: 'msg-1',
      clientMessageId: 'client-1',
      direction: 'outgoing',
      observedText: 'Hello, I can help you now.',
      sourceText: '你好，我现在可以帮你。',
      deliveredText: 'Hello, I can help you now.',
      detectedSourceLang: 'zh-hans-cn',
      targetLang: 'en-us',
      translationId: 'preview:runtime-source'
    }]
  }, { awaitQueued: true });

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].status, 'ready');
  assert.equal(result.items[0].displayText, 'こんにちは、今お手伝いできます。');
  assert.equal(result.items[0].provider, 'google-local');
  assert.equal(result.items[0].reasonCode, 'translated_message_display');
  assert.equal(translateCalls.length, 1);
  assert.equal(translateCalls[0].text, '你好，我现在可以帮你。');
  assert.equal(translateCalls[0].targetLang, 'ja-JP');
});

test('message display resolver translates outgoing visible source text when target language differs', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-source-same-visible-1',
      conversationId: 'conversation-display-resolver-2b',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-message-1b',
      clientMessageId: 'outgoing-client-1b',
      seq: 1,
      occurredAt: '2026-04-12T02:30:00.000Z',
      payload: {
        sourceText: 'test test test',
        deliveredText: 'test test test',
        sourceLangDetected: 'en',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      now: () => '2026-04-12T02:30:01.000Z',
      nextSeq: () => 180,
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '测试测试测试');
      }
    });

    const result = await resolver.resolve(
      {
        platform: 'telegram',
        viewId: 'telegram-view-1',
        accountId: 'instance-display-resolver',
        occurredAt: '2026-04-12T02:30:01.000Z',
        conversationId: 'conversation-display-resolver-2b',
        targetLang: 'zh-CN',
        mode: 'translate',
        items: [
          {
            messageId: 'outgoing-message-1b',
            clientMessageId: 'outgoing-client-1b',
            direction: 'outgoing',
            observedText: 'test test test'
          }
        ]
      },
      { awaitQueued: true }
    );

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '测试测试测试');
    assert.equal(result.items[0].provider, 'google-local');
    assert.equal(result.items[0].reasonCode, 'translated_message_display');
    assert.equal(translateCalls.length, 1);
    assert.equal(translateCalls[0].text, 'test test test');

    const db = new DatabaseSync(databasePath);
    try {
      const translationRow = db.prepare(`
        SELECT COUNT(*) AS count
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-resolver-2b', 'outgoing-message-1b');
      assert.equal(translationRow.count, 1);
    } finally {
      db.close();
    }
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver does not reuse outgoing latest translation as original source', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-source-archived-as-delivered-1',
      conversationId: 'conversation-display-resolver-outgoing-recovered',
      platform: 'whatsapp',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-source-archived-as-delivered-message-1',
      clientMessageId: 'outgoing-source-archived-as-delivered-client-1',
      seq: 1,
      occurredAt: '2026-04-12T02:35:00.000Z',
      payload: {
        sourceText: 'water starch',
        deliveredText: 'water starch',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });
    await runtime.append({
      eventId: 'outgoing-source-archived-as-delivered-translation-1',
      conversationId: 'conversation-display-resolver-outgoing-recovered',
      platform: 'whatsapp',
      accountId: 'instance-display-resolver',
      eventType: 'translation.completed',
      messageId: 'outgoing-source-archived-as-delivered-message-1',
      seq: 2,
      occurredAt: '2026-04-12T02:35:01.000Z',
      payload: {
        requestId: 'outgoing-source-archived-as-delivered-gap-fill-translation-1',
        text: 'water starch',
        sourceLang: 'en',
        targetLang: 'zh-CN',
        translatedText: '水淀粉',
        provider: 'google-local',
        mode: 'translate',
        translationPurpose: 'gap_fill',
        billableCharCount: 0,
        contextDigest: 'gap-fill:whatsapp'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '不应该调用');
      }
    });

    const result = await resolver.resolve({
      platform: 'whatsapp',
      viewId: 'whatsapp-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T02:35:02.000Z',
      conversationId: 'conversation-display-resolver-outgoing-recovered',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'outgoing-source-archived-as-delivered-message-1',
          clientMessageId: 'outgoing-source-archived-as-delivered-client-1',
          direction: 'outgoing',
          observedText: 'water starch'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '水淀粉');
    assert.equal(result.items[0].provider, 'google-local');
    assert.equal(result.items[0].reasonCode, 'cached_gap_fill_translation');
    assert.equal(translateCalls.length, 0);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver clears stale Chinese source language for non-Chinese archived outgoing text', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-archived-source-stale-zh-lang-1',
      conversationId: 'conversation-display-resolver-archived-stale-lang',
      platform: 'whatsapp',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-archived-stale-lang-message-1',
      clientMessageId: 'outgoing-archived-stale-lang-client-1',
      seq: 1,
      occurredAt: '2026-04-12T02:40:00.000Z',
      payload: {
        sourceText: 'Capelli spaziali simili',
        deliveredText: 'Capelli spaziali simili',
        sourceLangDetected: 'zh-hans-cn',
        deliveryStatus: 'sent'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      now: () => '2026-04-12T02:40:01.000Z',
      nextSeq: () => 190,
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '类似太空的头发');
      }
    });

    const result = await resolver.resolve(
      {
        platform: 'whatsapp',
        viewId: 'whatsapp-view-1',
        accountId: 'instance-display-resolver',
        occurredAt: '2026-04-12T02:40:01.000Z',
        conversationId: 'conversation-display-resolver-archived-stale-lang',
        targetLang: 'zh-CN',
        mode: 'translate',
        items: [
          {
            messageId: 'outgoing-archived-stale-lang-message-1',
            clientMessageId: 'outgoing-archived-stale-lang-client-1',
            direction: 'outgoing',
            observedText: 'Capelli spaziali simili'
          }
        ]
      },
      { awaitQueued: true }
    );

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '类似太空的头发');
    assert.equal(result.items[0].reasonCode, 'translated_message_display');
    assert.equal(translateCalls.length, 1);
    assert.equal(translateCalls[0].text, 'Capelli spaziali simili');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver translates outgoing delivered text when original source is missing', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-delivered-1',
      conversationId: 'conversation-display-resolver-3',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-message-2',
      clientMessageId: 'outgoing-client-2',
      seq: 1,
      occurredAt: '2026-04-12T03:00:00.000Z',
      payload: {
        deliveredText: 'hello from desktop',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      now: () => '2026-04-12T03:00:01.000Z',
      nextSeq: () => 200,
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '来自桌面的问候');
      }
    });

    const result = await resolver.resolve(
      {
        platform: 'telegram',
        viewId: 'telegram-view-1',
        accountId: 'instance-display-resolver',
        occurredAt: '2026-04-12T03:00:01.000Z',
        conversationId: 'conversation-display-resolver-3',
        targetLang: 'zh-CN',
        mode: 'translate',
        items: [
          {
            messageId: 'outgoing-message-2',
            clientMessageId: 'outgoing-client-2',
            direction: 'outgoing',
            observedText: 'hello from desktop'
          }
        ]
      },
      { awaitQueued: true }
    );

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '来自桌面的问候');
    assert.equal(result.items[0].reasonCode, 'translated_message_display');
    assert.equal(translateCalls.length, 1);
    assert.equal(translateCalls[0].text, 'hello from desktop');

    const db = new DatabaseSync(databasePath);
    try {
      const translationRow = db.prepare(`
        SELECT COUNT(*) AS count
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-resolver-3', 'outgoing-message-2');
      assert.equal(translationRow.count, 1);

      const messageRow = db.prepare(`
        SELECT source_text, delivered_text, translated_text_latest
        FROM conversation_message
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-resolver-3', 'outgoing-message-2');
      assert.deepEqual({ ...messageRow }, {
        source_text: null,
        delivered_text: 'hello from desktop',
        translated_text_latest: null
      });
    } finally {
      db.close();
    }
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver returns source original for outgoing protected tokens without translation', async () => {
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      findReusableTranslation: async () => null
    },
    appendEvent: async () => {},
    translate: async () => {
      throw new Error('non-linguistic outgoing display text should not request translation');
    },
    provider: 'google-local'
  });

  const result = await resolver.resolve({
    platform: 'whatsapp',
    viewId: 'whatsapp-view-1',
    accountId: 'instance-display-resolver',
    occurredAt: '2026-04-12T03:05:01.000Z',
    conversationId: 'conversation-display-resolver-non-linguistic',
    targetLang: 'zh-CN',
    mode: 'translate',
    items: [
      {
        messageId: 'outgoing-non-linguistic-1',
        direction: 'outgoing',
        observedText: '123456'
      },
      {
        messageId: 'outgoing-non-linguistic-2',
        direction: 'outgoing',
        observedText: 'https://example.com/order/1'
      },
      {
        messageId: 'outgoing-non-linguistic-3',
        direction: 'outgoing',
        observedText: 'sales@example.com'
      }
    ]
  }, { awaitQueued: true });

  assert.equal(result.summary.readyCount, 3);
  assert.equal(result.summary.skippedCount, 0);
  assert.deepEqual(result.items.map((item) => item.status), ['ready', 'ready', 'ready']);
  assert.deepEqual(result.items.map((item) => item.displayText), [
    '123456',
    'https://example.com/order/1',
    'sales@example.com'
  ]);
  assert.deepEqual(result.items.map((item) => item.reasonCode), [
    'source_original_number',
    'source_original_url',
    'source_original_email'
  ]);
});

test('message display resolver keeps protected incoming content as source original before translation', async () => {
  const translateCalls = [];
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      findReusableTranslation: async () => null,
      queryConversationAttachments: async () => ({ items: [], total: 0 })
    },
    appendEvent: async () => {
      throw new Error('appendEvent should not be called for non-linguistic skips');
    },
    translate: async (request) => {
      translateCalls.push(request);
      return createTranslationResult(request, '不应翻译');
    },
    provider: 'google-local'
  });

  const result = await resolver.resolve({
    platform: 'telegram',
    viewId: 'non-linguistic-view',
    accountId: 'non-linguistic-account',
    occurredAt: '2026-06-10T20:00:00.000Z',
    conversationId: 'non-linguistic-conversation',
    targetLang: 'zh-CN',
    mode: 'translate',
    items: [
      {
        messageId: 'incoming-number',
        direction: 'incoming',
        observedText: '1234567890'
      },
      {
        messageId: 'incoming-symbol-number',
        direction: 'incoming',
        observedText: '+1 (202) 555-0199'
      },
      {
        messageId: 'incoming-url',
        direction: 'incoming',
        observedText: 'https://example.com/order/1'
      },
      {
        messageId: 'incoming-email',
        direction: 'incoming',
        observedText: 'sales@example.com'
      },
      {
        messageId: 'incoming-wallet',
        direction: 'incoming',
        observedText: '0x1111111111111111111111111111111111111111'
      },
      {
        messageId: 'incoming-emoji',
        direction: 'incoming',
        observedText: '👨‍👩‍👧‍👦'
      },
      {
        messageId: 'incoming-mention',
        direction: 'incoming',
        observedText: '@john.doe'
      },
      {
        messageId: 'incoming-media-placeholder',
        direction: 'incoming',
        observedText: 'Photo'
      }
    ]
  }, { awaitQueued: true });

  assert.equal(translateCalls.length, 0);
  assert.equal(result.summary.readyCount, 7);
  assert.equal(result.summary.skippedCount, 1);
  assert.deepEqual(result.items.slice(0, 7).map((item) => item.status), [
    'ready',
    'ready',
    'ready',
    'ready',
    'ready',
    'ready',
    'ready'
  ]);
  assert.deepEqual(result.items.slice(0, 7).map((item) => item.displayText), [
    '1234567890',
    '+1 (202) 555-0199',
    'https://example.com/order/1',
    'sales@example.com',
    '0x1111111111111111111111111111111111111111',
    '👨‍👩‍👧‍👦',
    '@john.doe'
  ]);
  assert.deepEqual(result.items.map((item) => item.reasonCode), [
    'source_original_number',
    'source_original_number',
    'source_original_url',
    'source_original_email',
    'source_original_wallet',
    'source_original_non_linguistic',
    'source_original_mention',
    'pure_media_message'
  ]);
});

test('message display resolver keeps fast resolve batches out of diagnostics observer', async () => {
  const entries = [];
  setDesktopPerformanceDiagnosticsEnabled(true);
  setDesktopPerformanceObserver((entry) => entries.push(entry));

  try {
    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: {
        findCurrentMessage: async () => null,
        findReusableTranslation: async () => null,
        queryConversationAttachments: async () => ({ items: [], total: 0 })
      },
      appendEvent: async () => {},
      translate: async (request) => createTranslationResult(request, '不应翻译'),
      provider: 'google-local'
    });

    await resolver.resolve({
      platform: 'whatsapp',
      viewId: 'slow-diagnostics-view',
      accountId: 'slow-diagnostics-account',
      occurredAt: '2026-06-10T20:01:00.000Z',
      conversationId: 'slow-diagnostics-conversation',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'slow-diagnostics-number',
          direction: 'incoming',
          observedText: '123456'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(entries.some((entry) => entry.scope === 'message-display-translation' && entry.operation === 'resolve'), false);
  } finally {
    setDesktopPerformanceObserver(null);
    setDesktopPerformanceDiagnosticsEnabled(process.env.KT4_DESKTOP_PERF_DIAGNOSTICS !== '0');
  }
});

test('message display resolver does not reuse stale source language for outgoing observed delivered text', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-observed-stale-source-lang-1',
      conversationId: 'conversation-display-resolver-observed-stale-lang',
      platform: 'whatsapp',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-observed-stale-source-lang-message-1',
      clientMessageId: 'outgoing-observed-stale-source-lang-client-1',
      seq: 1,
      occurredAt: '2026-04-12T03:10:00.000Z',
      payload: {
        deliveredText: 'Capelli spaziali simili',
        sourceLangDetected: 'zh-hans-cn',
        deliveryStatus: 'sent'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      now: () => '2026-04-12T03:10:01.000Z',
      nextSeq: () => 210,
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '类似太空的头发');
      }
    });

    const result = await resolver.resolve(
      {
        platform: 'whatsapp',
        viewId: 'whatsapp-view-1',
        accountId: 'instance-display-resolver',
        occurredAt: '2026-04-12T03:10:01.000Z',
        conversationId: 'conversation-display-resolver-observed-stale-lang',
        targetLang: 'zh-CN',
        mode: 'translate',
        items: [
          {
            messageId: 'outgoing-observed-stale-source-lang-message-1',
            clientMessageId: 'outgoing-observed-stale-source-lang-client-1',
            direction: 'outgoing',
            observedText: 'Capelli spaziali simili'
          }
        ]
      },
      { awaitQueued: true }
    );

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '类似太空的头发');
    assert.equal(result.items[0].reasonCode, 'translated_message_display');
    assert.equal(translateCalls.length, 1);
    assert.equal(translateCalls[0].text, 'Capelli spaziali simili');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver dedupes temporary and stable outgoing display work without original source', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];
  let releaseTranslation;
  const translationGate = new Promise((resolve) => {
    releaseTranslation = resolve;
  });

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-display-dedupe-1',
      conversationId: 'conversation-display-resolver-4',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-temp-display-1',
      clientMessageId: 'outgoing-client-display-1',
      seq: 1,
      occurredAt: '2026-04-12T04:00:00.000Z',
      payload: {
        deliveredText: 'hello delivered once',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        await translationGate;
        return createTranslationResult(request, '只翻译一次');
      }
    });

    const first = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T04:00:01.000Z',
      conversationId: 'conversation-display-resolver-4',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'outgoing-temp-display-1',
          clientMessageId: 'outgoing-client-display-1',
          direction: 'outgoing',
          observedText: 'hello delivered once'
        }
      ]
    });

    const second = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-12T04:00:02.000Z',
      conversationId: 'conversation-display-resolver-4',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'outgoing-stable-display-1',
          clientMessageId: 'outgoing-client-display-1',
          direction: 'outgoing',
          observedText: 'hello delivered once'
        }
      ]
    });

    assert.equal(first.items[0].status, 'pending');
    assert.equal(first.items[0].reasonCode, 'translation_queued');
    assert.equal(second.items[0].status, 'pending');
    assert.equal(second.items[0].reasonCode, 'translation_in_flight');
    assert.equal(translateCalls.length, 1);

    releaseTranslation();
    await resolver.waitForIdle();
    assert.equal(translateCalls.length, 1);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver reuses archived outgoing source when telegram live message id drifts but visible delivered text still matches', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });
  const translateCalls = [];

  try {
    await runtime.init();
    await runtime.open(userId);
    await runtime.append({
      eventId: 'outgoing-display-drift-source-1',
      conversationId: 'conversation-display-resolver-drift-outgoing',
      platform: 'telegram',
      accountId: 'instance-display-resolver',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'outgoing-message-drift-1',
      clientMessageId: 'outgoing-client-drift-1',
      seq: 1,
      occurredAt: '2026-04-15T13:00:00.000Z',
      payload: {
        sourceText: '尽快回来看看',
        deliveredText: 'Come back and take a look',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });

    const resolver = createMessageDisplayTranslationResolver({
      archiveRuntime: runtime,
      appendEvent: (event) => runtime.append(event).then(() => undefined),
      provider: 'google-local',
      translate: async (request) => {
        translateCalls.push(request);
        return createTranslationResult(request, '不应该调用');
      }
    });

    const result = await resolver.resolve({
      platform: 'telegram',
      viewId: 'telegram-view-1',
      accountId: 'instance-display-resolver',
      occurredAt: '2026-04-15T13:00:01.000Z',
      conversationId: 'conversation-display-resolver-drift-outgoing',
      targetLang: 'zh-CN',
      mode: 'translate',
      items: [
        {
          messageId: 'outgoing-message-live-drift-2',
          clientMessageId: 'outgoing-client-live-drift-2',
          direction: 'outgoing',
          observedText: 'Come back and take a look'
        }
      ]
    }, { awaitQueued: true });

    assert.equal(result.summary.readyCount, 1);
    assert.equal(result.items[0].status, 'ready');
    assert.equal(result.items[0].displayText, '尽快回来看看');
    assert.equal(result.items[0].reasonCode, 'archived_outgoing_source');
    assert.equal(translateCalls.length, 0);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('message display resolver bounds non-awaited display batch work', async () => {
  let activeTranslations = 0;
  let maxActiveTranslations = 0;
  const pendingResolvers = [];
  const translateCalls = [];
  const resolver = createMessageDisplayTranslationResolver({
    archiveRuntime: {
      findCurrentMessage: async () => null,
      findReusableTranslation: async () => null,
      queryConversationAttachments: async () => ({ items: [], total: 0 })
    },
    appendEvent: async () => {},
    provider: 'google-local',
    maxConcurrency: 2,
    translate: async (request) => {
      translateCalls.push(request);
      activeTranslations += 1;
      maxActiveTranslations = Math.max(maxActiveTranslations, activeTranslations);
      try {
        await new Promise((resolve) => {
          pendingResolvers.push(resolve);
        });
        return createTranslationResult(request, `译文-${request.text}`);
      } finally {
        activeTranslations -= 1;
      }
    }
  });

  const result = await resolver.resolve({
    platform: 'whatsapp',
    viewId: 'bounded-batch-view',
    accountId: 'bounded-batch-account',
    occurredAt: '2026-06-22T01:00:00.000Z',
    conversationId: 'bounded-batch-conversation',
    targetLang: 'zh-CN',
    mode: 'translate',
    items: Array.from({ length: 6 }, (_, index) => ({
      messageId: `bounded-message-${index + 1}`,
      direction: 'incoming',
      observedText: `hello bounded ${index + 1}`
    }))
  });

  assert.equal(result.summary.pendingCount, 6);
  assert.equal(result.items.every((item) => item.status === 'pending'), true);
  assert.equal(maxActiveTranslations, 2);

  const releaseTimer = setInterval(() => {
    while (pendingResolvers.length > 0) {
      pendingResolvers.shift()();
    }
  }, 1);
  try {
    await resolver.waitForIdle();
  } finally {
    clearInterval(releaseTimer);
  }

  assert.equal(translateCalls.length, 6);
  assert.ok(maxActiveTranslations <= 2);
});
