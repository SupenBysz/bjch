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
  createArchiveRuntimeTracker,
  patchFsPromisesRmForArchiveRuntimeCleanup
} = require('./conversation-archive-test-utils.js');

const archiveRuntimeTracker = createArchiveRuntimeTracker();
patchFsPromisesRmForArchiveRuntimeCleanup(fsp, archiveRuntimeTracker);
const createConversationArchiveRuntime = archiveRuntimeTracker.wrap(createConversationArchiveRuntimeBase);

async function createTempUserDataPath() {
  return await fsp.mkdtemp(path.join(os.tmpdir(), 'kt4-archive-append-'));
}

function openDb(databasePath) {
  return new DatabaseSync(databasePath);
}

test('conversation archive runtime appends events, materializes current messages, and archives translations', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    const incomingEvent = {
      eventId: 'event-incoming-1',
      conversationId: 'conversation-1',
      platform: 'telegram',
      accountId: 'instance-telegram-1',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-1',
      seq: 10,
      occurredAt: '2026-04-08T08:00:00.000Z',
      payload: {
        text: 'Hello world',
        html: '<p>Hello world</p>',
        senderId: 'peer-1',
        sourceLangDetected: 'en-US',
        conversationTitle: 'Conversation One'
      }
    };

    const translationCompletedEvent = {
      eventId: 'translation-request-1:completed',
      conversationId: 'conversation-1',
      platform: 'telegram',
      accountId: 'instance-telegram-1',
      eventType: 'translation.completed',
      messageId: 'message-1',
      seq: 11,
      occurredAt: '2026-04-08T08:00:01.000Z',
      payload: {
        requestId: 'translation-request-1',
        text: 'Hello world',
        targetLang: 'zh-CN',
        translatedText: '你好，世界',
        provider: 'google-local',
        mode: 'translate',
        detectedSourceLang: 'en-US'
      }
    };

    assert.deepEqual(await runtime.append(incomingEvent), { accepted: true });
    assert.deepEqual(await runtime.append(translationCompletedEvent), { accepted: true });

    const afterAppendSnapshot = runtime.snapshot();
    assert.deepEqual(afterAppendSnapshot.counts, {
      threadCount: 1,
      messageEventCount: 2,
      currentMessageCount: 1,
      translationCount: 1,
      assetCount: 0,
      messageAssetCount: 0,
      analysisSnapshotCount: 0
    });
    assert.equal(afterAppendSnapshot.lastAppend?.eventType, 'translation.completed');
    assert.equal(afterAppendSnapshot.lastAppend?.conversationId, 'conversation-1');
    assert.equal(afterAppendSnapshot.lastAppend?.messageId, 'message-1');

    const openConversation = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-1',
      conversationId: 'conversation-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.deepEqual(openConversation.thread, {
      platform: 'telegram',
      instanceId: 'instance-telegram-1',
      accountId: 'instance-telegram-1',
      conversationId: 'conversation-1',
      peerId: 'peer-1',
      conversationTitle: 'Conversation One',
      contactProfileContactId: null,
      customerLanguageProfile: null,
      firstObservedAt: '2026-04-08T08:00:00.000Z',
      lastObservedAt: '2026-04-08T08:00:01.000Z',
      lastMessageId: 'message-1'
    });
    assert.deepEqual(openConversation.summary, {
      recentMessageCount: 1,
      incomingMessageCount: 1,
      outgoingMessageCount: 0,
      attachmentCount: 0,
      reusableTranslationCount: 1,
      latestTranslationCount: 0,
      missingTranslationCount: 0,
      gapFillRequestCount: 0
    });
    assert.equal(openConversation.items.length, 1);
    assert.equal(openConversation.items[0].needsGapFill, false);
    assert.equal(openConversation.items[0].reusableTranslation.translatedText, '你好，世界');
    assert.equal(openConversation.gapFillRequests.length, 0);

    const contextResult = await runtime.queryConversationContext({
      platform: 'telegram',
      accountId: 'instance-telegram-1',
      conversationId: 'conversation-1',
      messageLimit: 20,
      translatedMessageLimit: 20,
      attachmentLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.deepEqual(contextResult.thread, openConversation.thread);
    assert.deepEqual(contextResult.summary, {
      messageCount: 1,
      incomingMessageCount: 1,
      outgoingMessageCount: 0,
      translatedMessageCount: 1,
      sourceViewCount: 1,
      translatedViewCount: 1,
      attachmentCount: 0,
      reusedTranslationCount: 1,
      latestTranslationCount: 0,
      missingTranslationCount: 0
    });
    assert.equal(contextResult.messages.length, 1);
    assert.equal(contextResult.messages[0].sourceText, 'Hello world');
    assert.equal(contextResult.messages[0].translatedTextLatest, '你好，世界');
    assert.equal(contextResult.messages[0].translationResolution, 'reused');
    assert.equal(contextResult.messages[0].resolvedTranslatedText, '你好，世界');
    assert.equal(contextResult.translatedMessages.length, 1);
    assert.equal(contextResult.sourceView[0].text, 'Hello world');
    assert.equal(contextResult.translatedView[0].text, '你好，世界');
    assert.equal(contextResult.attachmentView.length, 0);

    const afterOpenSnapshot = runtime.snapshot();
    assert.equal(afterOpenSnapshot.lastOpenConversation?.conversationId, 'conversation-1');
    assert.equal(afterOpenSnapshot.lastOpenConversation?.targetLang, 'zh-CN');
    assert.equal(afterOpenSnapshot.lastOpenConversation?.mode, 'translate');
    assert.equal(afterOpenSnapshot.lastOpenConversation?.recentMessageCount, 1);
    assert.equal(afterOpenSnapshot.lastOpenConversation?.historicalTranslationCount, 1);
    assert.equal(afterOpenSnapshot.lastOpenConversation?.attachmentCount, 0);
    assert.equal(afterOpenSnapshot.lastOpenConversation?.reusableTranslationCount, 1);
    assert.equal(afterOpenSnapshot.lastOpenConversation?.gapFillRequestCount, 0);

    const db = openDb(databasePath);
    try {
      const threadRow = db.prepare(`
        SELECT conversation_title, last_message_id
        FROM conversation_thread
        WHERE user_id = ? AND conversation_id = ?
      `).get(userId, 'conversation-1');
      assert.deepEqual({ ...threadRow }, {
        conversation_title: 'Conversation One',
        last_message_id: 'message-1'
      });

      const eventCount = db.prepare(`
        SELECT COUNT(*) AS total
        FROM conversation_message_event
        WHERE user_id = ? AND conversation_id = ?
      `).get(userId, 'conversation-1');
      assert.equal(eventCount.total, 2);

      const messageRow = db.prepare(`
        SELECT
          source_text,
          source_lang_detected,
          message_state,
          translated_text_latest,
          translated_target_lang_latest
        FROM conversation_message
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-1', 'message-1');
      assert.deepEqual({ ...messageRow }, {
        source_text: 'Hello world',
        source_lang_detected: 'en-US',
        message_state: 'received',
        translated_text_latest: '你好，世界',
        translated_target_lang_latest: 'zh-CN'
      });

      const translationRow = db.prepare(`
        SELECT
          request_id,
          message_id,
          source_text,
          source_text_hash,
          source_lang,
          target_lang,
          translated_text,
          provider,
          mode
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-1', 'message-1');
      assert.equal(translationRow.request_id, 'translation-request-1');
      assert.equal(translationRow.message_id, 'message-1');
      assert.equal(translationRow.source_text, 'Hello world');
      assert.equal(translationRow.source_lang, 'en-US');
      assert.equal(translationRow.target_lang, 'zh-CN');
      assert.equal(translationRow.translated_text, '你好，世界');
      assert.equal(translationRow.provider, 'google-local');
      assert.equal(translationRow.mode, 'translate');
      assert.equal(typeof translationRow.source_text_hash, 'string');
      assert.equal(translationRow.source_text_hash.length, 64);
    } finally {
      db.close();
    }
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime promotes outgoing current message identity from client id to platform message id', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-outgoing-draft-promote-1',
      conversationId: 'conversation-promote-1',
      platform: 'telegram',
      accountId: 'instance-telegram-promote',
      eventType: 'message.outgoing.draft',
      direction: 'outgoing',
      clientMessageId: 'client-promote-1',
      seq: 20,
      occurredAt: '2026-04-08T09:00:00.000Z',
      payload: {
        text: 'hello from draft',
        translationStatus: 'pending',
        conversationTitle: 'Promotion Conversation'
      }
    });

    await runtime.append({
      eventId: 'translation-promote-1:completed',
      conversationId: 'conversation-promote-1',
      platform: 'telegram',
      accountId: 'instance-telegram-promote',
      eventType: 'translation.completed',
      messageId: 'client-promote-1',
      seq: 21,
      occurredAt: '2026-04-08T09:00:01.000Z',
      payload: {
        requestId: 'translation-promote-1',
        text: 'hello from draft',
        targetLang: 'zh-CN',
        translatedText: '来自草稿的问候',
        provider: 'google-local',
        mode: 'translate',
        detectedSourceLang: 'en-US'
      }
    });

    await runtime.append({
      eventId: 'event-outgoing-sent-promote-1',
      conversationId: 'conversation-promote-1',
      platform: 'telegram',
      accountId: 'instance-telegram-promote',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'telegram-message-promote-1',
      clientMessageId: 'client-promote-1',
      seq: 22,
      occurredAt: '2026-04-08T09:00:03.000Z',
      payload: {
        text: 'hello from draft',
        senderId: 'instance-telegram-promote',
        sentAt: '2026-04-08T09:00:03.000Z',
        conversationTitle: 'Promotion Conversation'
      }
    });

    await runtime.append({
      eventId: 'event-outgoing-sent-promote-duplicate',
      conversationId: 'conversation-promote-1',
      platform: 'telegram',
      accountId: 'instance-telegram-promote',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'telegram-message-promote-1',
      clientMessageId: 'client-promote-1',
      seq: 23,
      occurredAt: '2026-04-08T09:00:04.000Z',
      payload: {
        text: 'hello from draft',
        senderId: 'instance-telegram-promote',
        sentAt: '2026-04-08T09:00:04.000Z',
        conversationTitle: 'Promotion Conversation'
      }
    });

    const snapshot = runtime.snapshot();
    assert.equal(snapshot.counts.messageEventCount, 4);
    assert.equal(snapshot.counts.currentMessageCount, 1);
    assert.equal(snapshot.counts.translationCount, 1);

    const db = openDb(databasePath);
    try {
      const currentRows = db.prepare(`
        SELECT
          message_id,
          client_message_id,
          message_state,
          translated_text_latest,
          translated_target_lang_latest
        FROM conversation_message
        WHERE user_id = ?
          AND conversation_id = ?
          AND client_message_id = ?
      `).all(userId, 'conversation-promote-1', 'client-promote-1');
      assert.equal(currentRows.length, 1);
      assert.deepEqual({ ...currentRows[0] }, {
        message_id: 'telegram-message-promote-1',
        client_message_id: 'client-promote-1',
        message_state: 'sent',
        translated_text_latest: '来自草稿的问候',
        translated_target_lang_latest: 'zh-CN'
      });

      const translationRow = db.prepare(`
        SELECT message_id, translated_text
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ?
      `).get(userId, 'conversation-promote-1');
      assert.deepEqual({ ...translationRow }, {
        message_id: 'telegram-message-promote-1',
        translated_text: '来自草稿的问候'
      });
    } finally {
      db.close();
    }

    const openConversation = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-promote',
      conversationId: 'conversation-promote-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(openConversation.recentMessages.length, 1);
    assert.equal(openConversation.recentMessages[0].messageId, 'telegram-message-promote-1');
    assert.equal(openConversation.recentMessages[0].clientMessageId, 'client-promote-1');
    assert.equal(openConversation.summary.outgoingMessageCount, 1);
    assert.equal(openConversation.gapFillRequests.length, 0);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime materializes delivered text and outgoing status fields', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-outgoing-status-draft-1',
      conversationId: 'conversation-status-1',
      platform: 'telegram',
      accountId: 'instance-telegram-status',
      eventType: 'message.outgoing.draft',
      direction: 'outgoing',
      clientMessageId: 'client-status-1',
      seq: 30,
      occurredAt: '2026-04-08T10:00:00.000Z',
      payload: {
        text: 'hello from desktop',
        sourceMode: 'auto',
        targetLang: 'zh-CN',
        provider: 'google-local',
        translationStatus: 'pending',
        deliveryStatus: 'draft',
        conversationTitle: 'Status Conversation'
      }
    });

    await runtime.append({
      eventId: 'translation-status-1:completed',
      conversationId: 'conversation-status-1',
      platform: 'telegram',
      accountId: 'instance-telegram-status',
      eventType: 'translation.completed',
      messageId: 'client-status-1',
      clientMessageId: 'client-status-1',
      seq: 31,
      occurredAt: '2026-04-08T10:00:01.000Z',
      payload: {
        requestId: 'translation-status-1',
        text: 'hello from desktop',
        targetLang: 'zh-CN',
        translatedText: '来自桌面的问候',
        provider: 'google-local',
        mode: 'translate',
        detectedSourceLang: 'en'
      }
    });

    await runtime.append({
      eventId: 'event-outgoing-status-preflight-1',
      conversationId: 'conversation-status-1',
      platform: 'telegram',
      accountId: 'instance-telegram-status',
      eventType: 'message.outgoing.preflight',
      direction: 'outgoing',
      clientMessageId: 'client-status-1',
      seq: 32,
      occurredAt: '2026-04-08T10:00:02.000Z',
      payload: {
        text: 'hello from desktop',
        translatedText: '来自桌面的问候',
        deliveredText: '来自桌面的问候',
        targetLang: 'zh-CN',
        translationStatus: 'completed',
        deliveryStatus: 'preflight'
      }
    });

    await runtime.append({
      eventId: 'event-outgoing-status-sent-1',
      conversationId: 'conversation-status-1',
      platform: 'telegram',
      accountId: 'instance-telegram-status',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'telegram-message-status-1',
      clientMessageId: 'client-status-1',
      seq: 33,
      occurredAt: '2026-04-08T10:00:03.000Z',
      payload: {
        text: '来自桌面的问候',
        senderId: 'instance-telegram-status',
        sentAt: '2026-04-08T10:00:03.000Z'
      }
    });

    const db = openDb(databasePath);
    try {
      const row = db.prepare(`
        SELECT
          message_id,
          client_message_id,
          source_text,
          translated_text_latest,
          translated_target_lang_latest,
          delivered_text,
          delivered_lang,
          translation_status_latest,
          delivery_status_latest,
          message_state
        FROM conversation_message
        WHERE user_id = ?
          AND conversation_id = ?
          AND client_message_id = ?
      `).get(userId, 'conversation-status-1', 'client-status-1');

      assert.deepEqual({ ...row }, {
        message_id: 'telegram-message-status-1',
        client_message_id: 'client-status-1',
        source_text: 'hello from desktop',
        translated_text_latest: '来自桌面的问候',
        translated_target_lang_latest: 'zh-CN',
        delivered_text: '来自桌面的问候',
        delivered_lang: 'zh-CN',
        translation_status_latest: 'completed',
        delivery_status_latest: 'sent',
        message_state: 'sent'
      });
    } finally {
      db.close();
    }

    const opened = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-status',
      conversationId: 'conversation-status-1',
      recentMessageLimit: 10,
      historicalTranslationLimit: 10,
      targetLang: 'zh-CN',
      mode: 'translate'
    });

    assert.equal(opened.recentMessages[0].sourceText, 'hello from desktop');
    assert.equal(opened.recentMessages[0].deliveredText, '来自桌面的问候');
    assert.equal(opened.recentMessages[0].deliveredLang, 'zh-CN');
    assert.equal(opened.recentMessages[0].translationStatusLatest, 'completed');
    assert.equal(opened.recentMessages[0].deliveryStatusLatest, 'sent');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime stores message display translations without updating send translation state', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-display-source-1',
      conversationId: 'conversation-display-1',
      platform: 'telegram',
      accountId: 'instance-telegram-display',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-display-1',
      seq: 40,
      occurredAt: '2026-04-08T11:00:00.000Z',
      payload: {
        text: 'test test test',
        senderId: 'peer-display'
      }
    });

    await runtime.append({
      eventId: 'translation-display-1:completed',
      conversationId: 'conversation-display-1',
      platform: 'telegram',
      accountId: 'instance-telegram-display',
      eventType: 'translation.completed',
      messageId: 'message-display-1',
      seq: 41,
      occurredAt: '2026-04-08T11:00:01.000Z',
      payload: {
        requestId: 'translation-display-1',
        text: 'test test test',
        targetLang: 'zh-CN',
        translatedText: '测试测试测试',
        provider: 'google-local',
        mode: 'translate',
        detectedSourceLang: 'en',
        translationPurpose: 'message_display'
      }
    });

    const db = openDb(databasePath);
    try {
      const translationRow = db.prepare(`
        SELECT purpose, translated_text
        FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-1', 'message-display-1');
      assert.deepEqual({ ...translationRow }, {
        purpose: 'message_display',
        translated_text: '测试测试测试'
      });

      const messageRow = db.prepare(`
        SELECT
          source_text,
          translated_text_latest,
          translated_target_lang_latest,
          delivered_text,
          delivered_lang,
          translation_status_latest,
          delivery_status_latest
        FROM conversation_message
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-display-1', 'message-display-1');
      assert.deepEqual({ ...messageRow }, {
        source_text: 'test test test',
        translated_text_latest: null,
        translated_target_lang_latest: null,
        delivered_text: null,
        delivered_lang: null,
        translation_status_latest: null,
        delivery_status_latest: null
      });
    } finally {
      db.close();
    }

    const defaultReusable = await runtime.findReusableTranslation({
      platform: 'telegram',
      accountId: 'instance-telegram-display',
      conversationId: 'conversation-display-1',
      messageId: 'message-display-1',
      sourceText: 'test test test',
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(defaultReusable, null);

    const displayReusable = await runtime.findReusableTranslation({
      platform: 'telegram',
      accountId: 'instance-telegram-display',
      conversationId: 'conversation-display-1',
      messageId: 'message-display-1',
      sourceText: 'test test test',
      targetLang: 'zh-CN',
      mode: 'translate',
      translationPurpose: 'message_display'
    });
    assert.equal(displayReusable?.translationPurpose, 'message_display');
    assert.equal(displayReusable?.translatedText, '测试测试测试');

    const opened = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-display',
      conversationId: 'conversation-display-1',
      recentMessageLimit: 10,
      historicalTranslationLimit: 10,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(opened.summary.reusableTranslationCount, 0);
    assert.equal(opened.summary.missingTranslationCount, 1);
    assert.equal(opened.gapFillRequests.length, 1);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime repairs outgoing source text from sent event payloads', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const otherUserId = '2033502878064312322';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-outgoing-repair-1',
      conversationId: 'conversation-repair-1',
      platform: 'telegram',
      accountId: 'instance-telegram-repair',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'telegram-message-repair-1',
      clientMessageId: 'client-repair-1',
      seq: 60,
      occurredAt: '2026-04-16T10:00:00.000Z',
      payload: {
        text: 'Good coffee machine',
        sourceText: '善良的咖啡机',
        deliveredText: 'Good coffee machine',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });

    await runtime.open(otherUserId);
    const db = openDb(databasePath);
    try {
      db.prepare(`
        UPDATE conversation_message
        SET source_text = delivered_text
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).run(userId, 'conversation-repair-1', 'telegram-message-repair-1');
    } finally {
      db.close();
    }

    await runtime.open(userId);

    const repairedDb = openDb(databasePath);
    try {
      const row = repairedDb.prepare(`
        SELECT source_text, delivered_text
        FROM conversation_message
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).get(userId, 'conversation-repair-1', 'telegram-message-repair-1');
      assert.deepEqual({ ...row }, {
        source_text: '善良的咖啡机',
        delivered_text: 'Good coffee machine'
      });
    } finally {
      repairedDb.close();
    }
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime reuses message_display translations when telegram live message ids drift', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-display-drift-source-1',
      conversationId: 'conversation-display-drift-1',
      platform: 'telegram',
      accountId: 'instance-telegram-display-drift',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-display-native-1',
      seq: 42,
      occurredAt: '2026-04-15T11:00:00.000Z',
      payload: {
        text: 'What are you doing',
        senderId: 'peer-display-drift',
        sourceLangDetected: 'en'
      }
    });

    await runtime.append({
      eventId: 'translation-display-drift-1:completed',
      conversationId: 'conversation-display-drift-1',
      platform: 'telegram',
      accountId: 'instance-telegram-display-drift',
      eventType: 'translation.completed',
      messageId: 'message-display-native-1',
      seq: 43,
      occurredAt: '2026-04-15T11:00:01.000Z',
      payload: {
        requestId: 'translation-display-drift-1',
        text: 'What are you doing',
        targetLang: 'zh-CN',
        translatedText: '你在干什么',
        provider: 'google-local',
        mode: 'translate',
        detectedSourceLang: 'en',
        translationPurpose: 'message_display'
      }
    });

    const displayReusable = await runtime.findReusableTranslation({
      platform: 'telegram',
      accountId: 'instance-telegram-display-drift',
      conversationId: 'conversation-display-drift-1',
      messageId: 'message-display-live-2',
      sourceText: 'What are you doing',
      targetLang: 'zh-CN',
      mode: 'translate',
      translationPurpose: 'message_display'
    });

    assert.equal(displayReusable?.translationPurpose, 'message_display');
    assert.equal(displayReusable?.translatedText, '你在干什么');
    assert.equal(displayReusable?.provider, 'google-local');
    assert.equal(displayReusable?.messageId, 'message-display-live-2');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime reuses voice message_display translations across target language casing', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-display-voice-source-1',
      conversationId: 'conversation-display-voice-1',
      platform: 'whatsapp',
      accountId: 'instance-whatsapp-display-voice',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-display-voice-1',
      seq: 44,
      occurredAt: '2026-06-20T11:00:00.000Z',
      payload: {
        text: 'voice message',
        senderId: 'peer-display-voice'
      }
    });

    await runtime.append({
      eventId: 'translation-display-voice-1:completed',
      conversationId: 'conversation-display-voice-1',
      platform: 'whatsapp',
      accountId: 'instance-whatsapp-display-voice',
      eventType: 'translation.completed',
      messageId: 'message-display-voice-1',
      seq: 45,
      occurredAt: '2026-06-20T11:00:01.000Z',
      payload: {
        requestId: 'translation-display-voice-1',
        text: 'voice-sha-archived-1',
        targetLang: 'zh-cn',
        translatedText: '你好语音',
        provider: 'ai-context',
        mode: 'speech_translate',
        detectedSourceLang: 'en',
        translationPurpose: 'message_display'
      }
    });

    const displayReusable = await runtime.findReusableTranslation({
      platform: 'whatsapp',
      accountId: 'instance-whatsapp-display-voice',
      conversationId: 'conversation-display-voice-1',
      messageId: 'message-display-voice-1',
      sourceText: 'voice-sha-current-2',
      targetLang: 'zh-CN',
      mode: 'speech_translate',
      translationPurpose: 'message_display'
    });

    assert.equal(displayReusable?.translationPurpose, 'message_display');
    assert.equal(displayReusable?.mode, 'speech_translate');
    assert.equal(displayReusable?.targetLang, 'zh-cn');
    assert.equal(displayReusable?.translatedText, '你好语音');
    assert.equal(displayReusable?.provider, 'ai-context');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime finds current outgoing message by observed delivered text when telegram live message ids drift', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-outgoing-display-fallback-1',
      conversationId: 'conversation-current-fallback-1',
      platform: 'telegram',
      accountId: 'instance-telegram-current-fallback',
      eventType: 'message.outgoing.sent',
      direction: 'outgoing',
      messageId: 'telegram-message-current-fallback-1',
      clientMessageId: 'client-current-fallback-1',
      seq: 50,
      occurredAt: '2026-04-15T12:00:00.000Z',
      payload: {
        sourceText: '尽快回来看看',
        deliveredText: 'Come back and take a look',
        deliveredLang: 'en',
        deliveryStatus: 'sent'
      }
    });

    const currentMessage = await runtime.findCurrentMessage({
      platform: 'telegram',
      accountId: 'instance-telegram-current-fallback',
      conversationId: 'conversation-current-fallback-1',
      messageId: 'telegram-live-message-drift-2',
      observedText: 'Come back and take a look'
    });

    assert.equal(currentMessage?.messageId, 'telegram-message-current-fallback-1');
    assert.equal(currentMessage?.sourceText, '尽快回来看看');
    assert.equal(currentMessage?.deliveredText, 'Come back and take a look');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime finds reusable translations by reuse key and ignores stale source text', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-incoming-2',
      conversationId: 'conversation-2',
      platform: 'telegram',
      accountId: 'instance-telegram-2',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-2',
      seq: 20,
      occurredAt: '2026-04-08T09:00:00.000Z',
      payload: {
        text: 'Hello archive reuse',
        html: '<p>Hello archive reuse</p>',
        senderId: 'peer-2',
        sourceLangDetected: 'en-US',
        conversationTitle: 'Conversation Two'
      }
    });

    await runtime.append({
      eventId: 'translation-request-2:completed',
      conversationId: 'conversation-2',
      platform: 'telegram',
      accountId: 'instance-telegram-2',
      eventType: 'translation.completed',
      messageId: 'message-2',
      seq: 21,
      occurredAt: '2026-04-08T09:00:01.000Z',
      payload: {
        requestId: 'translation-request-2',
        text: 'Hello archive reuse',
        targetLang: 'zh-CN',
        translatedText: '你好，归档复用',
        provider: 'ai-context',
        mode: 'translate',
        detectedSourceLang: 'en-US'
      }
    });

    const reusableTranslation = await runtime.findReusableTranslation({
      platform: 'telegram',
      accountId: 'instance-telegram-2',
      conversationId: 'conversation-2',
      messageId: 'message-2',
      sourceText: 'Hello archive reuse',
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(reusableTranslation?.translatedText, '你好，归档复用');
    assert.equal(reusableTranslation?.sourceLang, 'en-US');

    const staleTranslation = await runtime.findReusableTranslation({
      platform: 'telegram',
      accountId: 'instance-telegram-2',
      conversationId: 'conversation-2',
      messageId: 'message-2',
      sourceText: 'Hello archive reuse changed',
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(staleTranslation, null);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime reuses latest message translation when translation archive rows are absent', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-incoming-latest-1',
      conversationId: 'conversation-latest-1',
      platform: 'telegram',
      accountId: 'instance-telegram-latest-1',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-latest-1',
      seq: 10,
      occurredAt: '2026-04-08T10:00:00.000Z',
      payload: {
        text: 'Reuse latest translation',
        html: '<p>Reuse latest translation</p>',
        senderId: 'peer-latest-1',
        sourceLangDetected: 'en-US',
        conversationTitle: 'Conversation Latest One'
      }
    });

    await runtime.append({
      eventId: 'translation-request-latest-1:completed',
      conversationId: 'conversation-latest-1',
      platform: 'telegram',
      accountId: 'instance-telegram-latest-1',
      eventType: 'translation.completed',
      messageId: 'message-latest-1',
      seq: 11,
      occurredAt: '2026-04-08T10:00:01.000Z',
      payload: {
        requestId: 'translation-request-latest-1',
        text: 'Reuse latest translation',
        targetLang: 'zh-CN',
        translatedText: '复用最新译文',
        provider: 'google-local',
        mode: 'translate',
        detectedSourceLang: 'en-US'
      }
    });

    const db = openDb(databasePath);
    try {
      db.prepare(`
        DELETE FROM conversation_translation
        WHERE user_id = ? AND conversation_id = ? AND message_id = ?
      `).run(userId, 'conversation-latest-1', 'message-latest-1');
    } finally {
      db.close();
    }

    const reusableTranslation = await runtime.findReusableTranslation({
      platform: 'telegram',
      accountId: 'instance-telegram-latest-1',
      conversationId: 'conversation-latest-1',
      messageId: 'message-latest-1',
      sourceText: 'Reuse latest translation',
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(reusableTranslation?.translatedText, '复用最新译文');
    assert.equal(reusableTranslation?.provider, 'message_latest');
    assert.equal(reusableTranslation?.sourceLang, 'en-US');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime invalidates stale incoming translations after edits and reuses the replacement translation', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-incoming-edit-1',
      conversationId: 'conversation-edit-1',
      platform: 'telegram',
      accountId: 'instance-telegram-edit-1',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-edit-1',
      seq: 30,
      occurredAt: '2026-04-08T11:00:00.000Z',
      payload: {
        text: 'Original text',
        html: '<p>Original text</p>',
        senderId: 'peer-edit-1',
        sourceLangDetected: 'en-US',
        conversationTitle: 'Conversation Edit One'
      }
    });

    await runtime.append({
      eventId: 'translation-request-edit-1:completed',
      conversationId: 'conversation-edit-1',
      platform: 'telegram',
      accountId: 'instance-telegram-edit-1',
      eventType: 'translation.completed',
      messageId: 'message-edit-1',
      seq: 31,
      occurredAt: '2026-04-08T11:00:01.000Z',
      payload: {
        requestId: 'translation-request-edit-1',
        text: 'Original text',
        targetLang: 'zh-CN',
        translatedText: '原始译文',
        provider: 'google-local',
        mode: 'translate',
        detectedSourceLang: 'en-US'
      }
    });

    const beforeEdit = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-edit-1',
      conversationId: 'conversation-edit-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(beforeEdit.summary.reusableTranslationCount, 1);
    assert.equal(beforeEdit.summary.gapFillRequestCount, 0);
    assert.equal(beforeEdit.items[0].resolvedTranslatedText, '原始译文');

    await runtime.append({
      eventId: 'event-message-edit-1',
      conversationId: 'conversation-edit-1',
      platform: 'telegram',
      accountId: 'instance-telegram-edit-1',
      eventType: 'message.edited',
      direction: 'incoming',
      messageId: 'message-edit-1',
      seq: 32,
      occurredAt: '2026-04-08T11:01:00.000Z',
      payload: {
        text: 'Updated text',
        html: '<p>Updated text</p>',
        editedAt: '2026-04-08T11:01:00.000Z'
      }
    });

    const afterEdit = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-edit-1',
      conversationId: 'conversation-edit-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(afterEdit.summary.reusableTranslationCount, 0);
    assert.equal(afterEdit.summary.latestTranslationCount, 0);
    assert.equal(afterEdit.summary.missingTranslationCount, 1);
    assert.equal(afterEdit.summary.gapFillRequestCount, 1);
    assert.equal(afterEdit.items[0].translationResolution, 'missing');
    assert.equal(afterEdit.items[0].resolvedTranslatedText, null);
    assert.equal(afterEdit.items[0].needsGapFill, true);
    assert.equal(afterEdit.gapFillRequests[0].sourceText, 'Updated text');

    await runtime.append({
      eventId: 'translation-request-edit-2:completed',
      conversationId: 'conversation-edit-1',
      platform: 'telegram',
      accountId: 'instance-telegram-edit-1',
      eventType: 'translation.completed',
      messageId: 'message-edit-1',
      seq: 33,
      occurredAt: '2026-04-08T11:01:01.000Z',
      payload: {
        requestId: 'translation-request-edit-2',
        text: 'Updated text',
        targetLang: 'zh-CN',
        translatedText: '更新译文',
        provider: 'google-local',
        mode: 'translate',
        detectedSourceLang: 'en-US'
      }
    });

    const afterReplacementTranslation = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-edit-1',
      conversationId: 'conversation-edit-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(afterReplacementTranslation.summary.reusableTranslationCount, 1);
    assert.equal(afterReplacementTranslation.summary.gapFillRequestCount, 0);
    assert.equal(afterReplacementTranslation.items[0].translationResolution, 'reused');
    assert.equal(afterReplacementTranslation.items[0].resolvedTranslatedText, '更新译文');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime excludes deleted incoming messages from open-conversation gap fill', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-incoming-delete-1',
      conversationId: 'conversation-delete-1',
      platform: 'telegram',
      accountId: 'instance-telegram-delete-1',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-delete-1',
      seq: 40,
      occurredAt: '2026-04-08T12:00:00.000Z',
      payload: {
        text: 'Delete me later',
        html: '<p>Delete me later</p>',
        senderId: 'peer-delete-1',
        sourceLangDetected: 'en-US',
        conversationTitle: 'Conversation Delete One'
      }
    });

    const beforeDelete = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-delete-1',
      conversationId: 'conversation-delete-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(beforeDelete.summary.gapFillRequestCount, 1);
    assert.equal(beforeDelete.items[0].needsGapFill, true);

    await runtime.append({
      eventId: 'event-message-delete-1',
      conversationId: 'conversation-delete-1',
      platform: 'telegram',
      accountId: 'instance-telegram-delete-1',
      eventType: 'message.deleted',
      direction: 'incoming',
      messageId: 'message-delete-1',
      seq: 41,
      occurredAt: '2026-04-08T12:01:00.000Z',
      payload: {
        deletedAt: '2026-04-08T12:01:00.000Z'
      }
    });

    const afterDelete = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-delete-1',
      conversationId: 'conversation-delete-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(afterDelete.summary.recentMessageCount, 0);
    assert.equal(afterDelete.summary.missingTranslationCount, 0);
    assert.equal(afterDelete.summary.gapFillRequestCount, 0);
    assert.equal(afterDelete.recentMessages.length, 0);
    assert.equal(afterDelete.items.length, 0);
    assert.equal(afterDelete.gapFillRequests.length, 0);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});

test('conversation archive runtime queries attachment metadata view alongside conversation context', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const runtime = createConversationArchiveRuntime({ userDataPath });

  try {
    await runtime.init();
    await runtime.open(userId);

    await runtime.append({
      eventId: 'event-incoming-asset-1',
      conversationId: 'conversation-assets',
      platform: 'telegram',
      accountId: 'instance-telegram-assets',
      eventType: 'message.incoming',
      direction: 'incoming',
      messageId: 'message-assets-1',
      seq: 30,
      occurredAt: '2026-04-08T10:00:00.000Z',
      payload: {
        text: 'Asset carrying message',
        html: '<p>Asset carrying message</p>',
        senderId: 'peer-assets',
        conversationTitle: 'Conversation Assets',
        attachments: [
          {
            assetLocalId: 'asset-local-1',
            kind: 'image',
            mimeType: 'image/png',
            fileName: 'asset.png',
            sizeBytes: 1234,
            sha256: 'sha256-asset',
            sourceUrl: 'https://example.invalid/asset.png',
            localStagingPath: '/tmp/asset.png',
            sortOrder: 1
          }
        ]
      }
    });

    const snapshot = runtime.snapshot();
    assert.equal(snapshot.assetUploadSummary.pendingCaptureCount, 0);
    assert.equal(snapshot.assetUploadSummary.pendingUploadCount, 1);
    assert.equal(snapshot.assetUploadSummary.uploadedCount, 0);
    assert.equal(snapshot.assetUploadSummary.failedCount, 0);

    const uploadQueue = await runtime.queryAssetUploadQueue({
      limit: 10
    });

    assert.equal(uploadQueue.items.length, 1);
    assert.equal(uploadQueue.items[0].assetLocalId, 'asset-local-1');
    assert.equal(uploadQueue.items[0].platform, 'telegram');
    assert.equal(uploadQueue.items[0].accountId, 'instance-telegram-assets');
    assert.equal(uploadQueue.items[0].uploadStatus, 'pending_upload');

    const resumedAsset = await runtime.updateAssetUploadRecord({
      assetLocalId: 'asset-local-1',
      uploadStatus: 'pending_upload',
      resumeStatus: 'registering_asset_service',
      uploadSessionId: 'upload-session-asset-1',
      uploadAuthorizationId: 'upload-auth-asset-1',
      uploadAuthorizationExpiresAt: '2026-04-08T10:10:00.000Z',
      uploadAuthorizationConsumedAt: '2026-04-08T10:00:05.000Z',
      objectKey: 'objects/conversation-assets/asset.png'
    });

    assert.equal(resumedAsset?.resumeStatus, 'registering_asset_service');
    assert.equal(resumedAsset?.uploadSessionId, 'upload-session-asset-1');
    assert.equal(resumedAsset?.uploadAuthorizationId, 'upload-auth-asset-1');
    assert.equal(resumedAsset?.uploadAuthorizationConsumedAt, '2026-04-08T10:00:05.000Z');

    const uploadQueueAfterResume = await runtime.queryAssetUploadQueue({
      limit: 10
    });

    assert.equal(uploadQueueAfterResume.items.length, 1);
    assert.equal(uploadQueueAfterResume.items[0].resumeStatus, 'registering_asset_service');
    assert.equal(uploadQueueAfterResume.items[0].uploadSessionId, 'upload-session-asset-1');
    assert.equal(uploadQueueAfterResume.items[0].uploadAuthorizationId, 'upload-auth-asset-1');

    const uploadedAsset = await runtime.updateAssetUploadRecord({
      assetLocalId: 'asset-local-1',
      uploadStatus: 'uploaded',
      resumeStatus: 'uploaded',
      previousStatus: null,
      uploadSessionId: 'upload-session-asset-1',
      uploadAuthorizationId: 'upload-auth-asset-1',
      uploadAuthorizationExpiresAt: '2026-04-08T10:10:00.000Z',
      uploadAuthorizationConsumedAt: '2026-04-08T10:00:05.000Z',
      assetServiceAssetId: 'asset-service-asset-1',
      objectKey: 'objects/conversation-assets/asset.png',
      downloadUrlSnapshot: 'https://download.invalid/asset.png',
      uploadedAt: '2026-04-08T10:00:06.000Z'
    });

    assert.equal(uploadedAsset?.uploadStatus, 'uploaded');
    assert.equal(uploadedAsset?.resumeStatus, 'uploaded');
    assert.equal(uploadedAsset?.assetServiceAssetId, 'asset-service-asset-1');
    assert.equal(uploadedAsset?.objectKey, 'objects/conversation-assets/asset.png');

    const uploadedSnapshot = runtime.snapshot();
    assert.equal(uploadedSnapshot.assetUploadSummary.pendingCaptureCount, 0);
    assert.equal(uploadedSnapshot.assetUploadSummary.pendingUploadCount, 0);
    assert.equal(uploadedSnapshot.assetUploadSummary.uploadedCount, 1);
    assert.equal(uploadedSnapshot.assetUploadSummary.failedCount, 0);

    const pendingQueueAfterUpload = await runtime.queryAssetUploadQueue({
      limit: 10
    });
    assert.equal(pendingQueueAfterUpload.items.length, 0);

    const contextResult = await runtime.queryConversationContext({
      platform: 'telegram',
      accountId: 'instance-telegram-assets',
      conversationId: 'conversation-assets',
      messageLimit: 10,
      translatedMessageLimit: 10,
      attachmentLimit: 10
    });

    assert.deepEqual(contextResult.thread, {
      platform: 'telegram',
      instanceId: 'instance-telegram-assets',
      accountId: 'instance-telegram-assets',
      conversationId: 'conversation-assets',
      peerId: 'peer-assets',
      conversationTitle: 'Conversation Assets',
      contactProfileContactId: null,
      customerLanguageProfile: null,
      firstObservedAt: '2026-04-08T10:00:00.000Z',
      lastObservedAt: '2026-04-08T10:00:00.000Z',
      lastMessageId: 'message-assets-1'
    });
    assert.deepEqual(contextResult.summary, {
      messageCount: 1,
      incomingMessageCount: 1,
      outgoingMessageCount: 0,
      translatedMessageCount: 0,
      sourceViewCount: 1,
      translatedViewCount: 0,
      attachmentCount: 1
    });
    assert.equal(contextResult.messages.length, 1);
    assert.equal(contextResult.messages[0].attachmentCount, 1);
    assert.equal(contextResult.attachmentView.length, 1);
    assert.equal(contextResult.attachmentView[0].assetLocalId, 'asset-local-1');
    assert.equal(contextResult.attachmentView[0].platform, 'telegram');
    assert.equal(contextResult.attachmentView[0].uploadStatus, 'uploaded');
    assert.equal(contextResult.attachmentView[0].sourceUrl, 'https://example.invalid/asset.png');

    const openConversation = await runtime.openConversation({
      platform: 'telegram',
      accountId: 'instance-telegram-assets',
      conversationId: 'conversation-assets',
      recentMessageLimit: 10,
      targetLang: 'zh-CN',
      mode: 'translate'
    });
    assert.equal(openConversation.summary.attachmentCount, 1);

    const attachmentView = await runtime.queryConversationAttachments({
      platform: 'telegram',
      accountId: 'instance-telegram-assets',
      conversationId: 'conversation-assets'
    });
    assert.equal(attachmentView.length, 1);
    assert.equal(attachmentView[0].assetLocalId, 'asset-local-1');

    const afterOpenSnapshot = runtime.snapshot();
    assert.equal(afterOpenSnapshot.lastOpenConversation?.attachmentCount, 1);
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});
