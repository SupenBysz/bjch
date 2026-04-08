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

async function createTempUserDataPath() {
  return await fsp.mkdtemp(path.join(os.tmpdir(), 'kt3-archive-append-'));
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
      attachmentLimit: 20
    });
    assert.equal(contextResult.messages.length, 1);
    assert.equal(contextResult.messages[0].sourceText, 'Hello world');
    assert.equal(contextResult.messages[0].translatedTextLatest, '你好，世界');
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

test('conversation archive runtime queries attachment metadata view alongside conversation context', async () => {
  const userDataPath = await createTempUserDataPath();
  const userId = '2033502878064312321';
  const databasePath = buildConversationArchiveDatabasePath(userDataPath, userId);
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
        conversationTitle: 'Conversation Assets'
      }
    });

    const db = openDb(databasePath);
    try {
      db.prepare(`
        INSERT INTO conversation_asset (
          asset_local_id,
          user_id,
          platform,
          instance_id,
          account_id,
          conversation_id,
          message_id,
          kind,
          mime_type,
          file_name,
          size_bytes,
          sha256,
          source_url,
          local_staging_path,
          asset_service_asset_id,
          object_key,
          download_url_snapshot,
          upload_status,
          created_at,
          uploaded_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'asset-local-1',
        userId,
        'telegram',
        'instance-telegram-assets',
        'instance-telegram-assets',
        'conversation-assets',
        'message-assets-1',
        'image',
        'image/png',
        'asset.png',
        1234,
        'sha256-asset',
        'https://example.invalid/asset.png',
        '/tmp/asset.png',
        'asset-service-1',
        'objects/asset.png',
        'https://download.invalid/asset.png',
        'uploaded',
        '2026-04-08T10:00:05.000Z',
        '2026-04-08T10:00:06.000Z'
      );
      db.prepare(`
        INSERT INTO conversation_message_asset (
          conversation_id,
          message_id,
          asset_local_id,
          sort_order
        ) VALUES (?, ?, ?, ?)
      `).run('conversation-assets', 'message-assets-1', 'asset-local-1', 1);
    } finally {
      db.close();
    }

    const contextResult = await runtime.queryConversationContext({
      platform: 'telegram',
      accountId: 'instance-telegram-assets',
      conversationId: 'conversation-assets',
      messageLimit: 10,
      translatedMessageLimit: 10,
      attachmentLimit: 10
    });

    assert.equal(contextResult.messages.length, 1);
    assert.equal(contextResult.messages[0].attachmentCount, 1);
    assert.equal(contextResult.attachmentView.length, 1);
    assert.equal(contextResult.attachmentView[0].assetLocalId, 'asset-local-1');
    assert.equal(contextResult.attachmentView[0].uploadStatus, 'uploaded');
    assert.equal(contextResult.attachmentView[0].objectKey, 'objects/asset.png');
  } finally {
    await fsp.rm(userDataPath, { recursive: true, force: true });
  }
});
