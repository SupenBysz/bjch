'use strict';

const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  createConversationArchiveRuntime
} = require('../dist/conversation-archive-runtime.js');
const {
  buildConversationArchiveDatabasePath
} = require('../dist/conversation-archive-schema.js');
const {
  createMessageDisplayTranslationResolver
} = require('../dist/message-display-translation-resolver.js');

async function createTempUserDataPath() {
  return await fsp.mkdtemp(path.join(os.tmpdir(), 'kt3-message-display-'));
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
    assert.equal(result.items[0].displayText, '来自桌面的问候');
    assert.equal(result.items[0].reasonCode, 'translated_message_display');
    assert.equal(translateCalls.length, 1);
    assert.equal(translateCalls[0].text, 'hello from desktop');

    const db = new DatabaseSync(databasePath);
    try {
      const translationRow = db.prepare(`
        SELECT purpose, source_text, translated_text
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-resolver-3', 'outgoing-message-2');
      assert.deepEqual({ ...translationRow }, {
        purpose: 'message_display',
        source_text: 'hello from desktop',
        translated_text: '来自桌面的问候'
      });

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

test('message display resolver dedupes temporary and stable outgoing display work by client id', async () => {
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
    assert.equal(translateCalls[0].clientMessageId, 'outgoing-client-display-1');

    releaseTranslation();
    await resolver.waitForIdle();
    assert.equal(translateCalls.length, 1);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});
