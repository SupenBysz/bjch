'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  areConversationTranslationReuseKeysEqual,
  buildConversationTranslationReuseKey,
  buildConversationTranslationSourceTextHash,
  canReuseConversationTranslation,
  createConversationTranslationArchiveRecordFromCompletedEvent,
  selectReusableConversationTranslation
} = require('../dist/conversation-translation-archive.js');

const {
  buildConversationArchiveOpenConversationQueries,
  buildConversationArchiveOpenConversationResult,
  buildConversationArchiveQueryConversationContextResult
} = require('../dist/conversation-archive-query.js');

function buildMessage(overrides = {}) {
  return {
    messageId: 'msg-1',
    clientMessageId: 'client-msg-1',
    direction: 'incoming',
    senderRole: 'peer',
    sourceText: 'Hello\r\nworld',
    sourceTextHash: buildConversationTranslationSourceTextHash('Hello\r\nworld'),
    translatedTextLatest: null,
    translatedTargetLangLatest: null,
    sourceLangDetected: 'en',
    messageState: 'normal',
    attachmentCount: 0,
    sentAt: '2026-04-08T01:02:03.000Z',
    updatedAt: '2026-04-08T01:02:03.000Z',
    ...overrides
  };
}

function buildTranslation(overrides = {}) {
  return {
    translationId: 'translation-1',
    requestId: 'request-1',
    reuseKey: buildConversationTranslationReuseKey({
      platform: 'telegram',
      accountId: 'telegram:account-1',
      conversationId: 'conversation-1',
      messageId: 'msg-1',
      sourceText: 'Hello\r\nworld',
      targetLang: 'zh-CN',
      mode: 'translate'
    }),
    translatedText: '你好，世界',
    provider: 'ai-context',
    createdAt: '2026-04-08T01:02:03.000Z',
    ...overrides
  };
}

function buildThread(overrides = {}) {
  return {
    platform: 'telegram',
    instanceId: 'telegram:account-1',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    peerId: 'peer-1',
    conversationTitle: 'Conversation One',
    contactProfileContactId: null,
    customerLanguageProfile: 'en-US',
    firstObservedAt: '2026-04-08T01:00:00.000Z',
    lastObservedAt: '2026-04-08T01:05:00.000Z',
    lastMessageId: 'msg-1',
    ...overrides
  };
}

test('buildConversationTranslationSourceTextHash normalizes line endings but preserves text content', () => {
  assert.equal(
    buildConversationTranslationSourceTextHash('Hello\r\nworld'),
    buildConversationTranslationSourceTextHash('Hello\nworld')
  );
  assert.notEqual(
    buildConversationTranslationSourceTextHash('Hello world'),
    buildConversationTranslationSourceTextHash('Hello  world')
  );
});

test('createConversationTranslationArchiveRecordFromCompletedEvent preserves surrounding newlines', () => {
  const record = createConversationTranslationArchiveRecordFromCompletedEvent({
    eventId: 'translation-newline-1',
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    eventType: 'translation.completed',
    messageId: 'msg-newline-1',
    seq: 1,
    occurredAt: '2026-06-15T00:00:00.000Z',
    payload: {
      requestId: 'request-newline-1',
      text: '\r\nHello 😊\r\n',
      targetLang: 'zh-CN',
      translatedText: '\r\n你好 😊\r\n',
      provider: 'google-local',
      mode: 'translate'
    }
  });

  assert.ok(record);
  assert.equal(record.sourceText, '\nHello 😊\n');
  assert.equal(record.translatedText, '\n你好 😊\n');
});

test('buildConversationTranslationReuseKey derives the hash and key equality is exact', () => {
  const left = buildConversationTranslationReuseKey({
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'msg-1',
    sourceText: 'Hello\r\nworld',
    targetLang: 'zh-CN',
    mode: 'translate'
  });
  const right = buildConversationTranslationReuseKey({
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'msg-1',
    sourceText: 'Hello\nworld',
    targetLang: 'zh-CN',
    mode: 'translate'
  });
  const differentMode = buildConversationTranslationReuseKey({
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'msg-1',
    sourceText: 'Hello\nworld',
    targetLang: 'zh-CN',
    mode: 'translate_with_context'
  });

  assert.deepEqual(left, right);
  assert.equal(areConversationTranslationReuseKeysEqual(left, right), true);
  assert.equal(areConversationTranslationReuseKeysEqual(left, differentMode), false);
});

test('canReuseConversationTranslation only returns true for matching reuse keys', () => {
  const reuseKey = buildConversationTranslationReuseKey({
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'msg-1',
    sourceText: 'Hello\r\nworld',
    targetLang: 'zh-CN',
    mode: 'translate'
  });

  assert.equal(canReuseConversationTranslation(buildTranslation(), reuseKey), true);
  assert.equal(
    canReuseConversationTranslation(
      buildTranslation({
        reuseKey: {
          ...reuseKey,
          sourceTextHash: buildConversationTranslationSourceTextHash('Hello world')
        }
      }),
      reuseKey
    ),
    false
  );
  assert.equal(canReuseConversationTranslation(null, reuseKey), false);
});

test('selectReusableConversationTranslation prefers the latest matching record', () => {
  const reuseKey = buildConversationTranslationReuseKey({
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'msg-1',
    sourceText: 'Hello\r\nworld',
    targetLang: 'zh-CN',
    mode: 'translate'
  });

  const older = buildTranslation({
    translationId: 'translation-older',
    translatedText: '旧译文',
    createdAt: '2026-04-08T01:02:03.000Z',
    reuseKey
  });
  const newer = buildTranslation({
    translationId: 'translation-newer',
    translatedText: '新译文',
    createdAt: '2026-04-08T01:05:03.000Z',
    reuseKey
  });

  assert.equal(selectReusableConversationTranslation([older, newer], reuseKey), newer);
});

test('buildConversationArchiveOpenConversationQueries builds the recent-message and historical-translation inputs', () => {
  assert.deepEqual(
    buildConversationArchiveOpenConversationQueries({
      platform: 'telegram',
      accountId: 'telegram:account-1',
      conversationId: 'conversation-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate_with_context'
    }),
    {
      recentMessages: {
        platform: 'telegram',
        accountId: 'telegram:account-1',
        conversationId: 'conversation-1',
        limit: 20
      },
      historicalTranslations: {
        platform: 'telegram',
        accountId: 'telegram:account-1',
        conversationId: 'conversation-1',
        targetLang: 'zh-CN',
        mode: 'translate_with_context',
        limit: 20
      }
    }
  );
});

test('buildConversationArchiveOpenConversationResult joins reusable translations and emits gap-fill requests', () => {
  const input = {
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    recentMessageLimit: 20,
    historicalTranslationLimit: 10,
    targetLang: 'zh-CN',
    mode: 'translate'
  };

  const matchingReuseKey = buildConversationTranslationReuseKey({
    platform: input.platform,
    accountId: input.accountId,
    conversationId: input.conversationId,
    messageId: 'msg-1',
    sourceText: 'Hello\r\nworld',
    targetLang: input.targetLang,
    mode: input.mode
  });

  const result = buildConversationArchiveOpenConversationResult(
    input,
    buildThread(),
    [
      buildMessage({
        messageId: 'msg-1',
        sourceText: 'Hello\r\nworld',
        sourceTextHash: buildConversationTranslationSourceTextHash('Hello\r\nworld')
      }),
      buildMessage({
        messageId: 'msg-2',
        sourceText: 'Needs translation',
        sourceTextHash: buildConversationTranslationSourceTextHash('Needs translation')
      })
    ],
    [
      buildTranslation({
        translationId: 'translation-1',
        reuseKey: matchingReuseKey,
        translatedText: '你好，世界',
        createdAt: '2026-04-08T01:02:03.000Z'
      }),
      buildTranslation({
        translationId: 'translation-2',
        reuseKey: {
          ...matchingReuseKey,
          messageId: 'msg-2',
          sourceTextHash: buildConversationTranslationSourceTextHash('Different text')
        },
        translatedText: '别的译文',
        createdAt: '2026-04-08T01:03:03.000Z'
      })
    ]
  );

  assert.deepEqual(result.queries, {
    recentMessages: {
      platform: 'telegram',
      accountId: 'telegram:account-1',
      conversationId: 'conversation-1',
      limit: 20
    },
    historicalTranslations: {
      platform: 'telegram',
      accountId: 'telegram:account-1',
      conversationId: 'conversation-1',
      targetLang: 'zh-CN',
      mode: 'translate',
      limit: 10
    }
  });
  assert.deepEqual(result.thread, buildThread());
  assert.deepEqual(result.summary, {
    recentMessageCount: 2,
    incomingMessageCount: 2,
    outgoingMessageCount: 0,
    attachmentCount: 0,
    reusableTranslationCount: 1,
    latestTranslationCount: 0,
    missingTranslationCount: 1,
    gapFillRequestCount: 1
  });

  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].needsGapFill, false);
  assert.equal(result.items[0].translationResolution, 'reused');
  assert.equal(result.items[0].resolvedTranslatedText, '你好，世界');
  assert.equal(result.items[0].reusableTranslation.translatedText, '你好，世界');
  assert.equal(result.items[1].needsGapFill, true);
  assert.equal(result.items[1].translationResolution, 'missing');
  assert.equal(result.gapFillRequests.length, 1);
  assert.deepEqual(result.gapFillRequests[0], {
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageId: 'msg-2',
    sourceText: 'Needs translation',
    sourceTextHash: buildConversationTranslationSourceTextHash('Needs translation'),
    sourceLangDetected: 'en',
    targetLang: 'zh-CN',
    mode: 'translate',
    reuseKey: result.items[1].reuseKey
  });
});

test('buildConversationArchiveOpenConversationResult falls back to latest message translation for matching target language', () => {
  const input = {
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    recentMessageLimit: 20,
    historicalTranslationLimit: 10,
    targetLang: 'zh-CN',
    mode: 'translate'
  };

  const result = buildConversationArchiveOpenConversationResult(
    input,
    buildThread({
      conversationId: 'conversation-1',
      lastMessageId: 'msg-latest'
    }),
    [
      buildMessage({
        messageId: 'msg-latest',
        sourceText: 'Already translated',
        sourceTextHash: buildConversationTranslationSourceTextHash('Already translated'),
        translatedTextLatest: '已经翻译',
        translatedTargetLangLatest: 'zh-CN'
      })
    ],
    []
  );

  assert.equal(result.items.length, 1);
  assert.equal(result.thread?.lastMessageId, 'msg-latest');
  assert.deepEqual(result.summary, {
    recentMessageCount: 1,
    incomingMessageCount: 1,
    outgoingMessageCount: 0,
    attachmentCount: 0,
    reusableTranslationCount: 0,
    latestTranslationCount: 1,
    missingTranslationCount: 0,
    gapFillRequestCount: 0
  });
  assert.equal(result.items[0].translationResolution, 'message_latest');
  assert.equal(result.items[0].resolvedTranslatedText, '已经翻译');
  assert.equal(result.items[0].needsGapFill, false);
  assert.equal(result.gapFillRequests.length, 0);
});

test('buildConversationArchiveOpenConversationResult does not request gap fill for deleted incoming messages', () => {
  const input = {
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    recentMessageLimit: 20,
    historicalTranslationLimit: 10,
    targetLang: 'zh-CN',
    mode: 'translate'
  };

  const result = buildConversationArchiveOpenConversationResult(
    input,
    buildThread({
      conversationId: 'conversation-1',
      lastMessageId: 'msg-deleted'
    }),
    [
      buildMessage({
        messageId: 'msg-deleted',
        sourceText: 'Deleted message',
        sourceTextHash: buildConversationTranslationSourceTextHash('Deleted message'),
        messageState: 'deleted',
        translatedTextLatest: null,
        translatedTargetLangLatest: null
      })
    ],
    []
  );

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].translationResolution, 'missing');
  assert.equal(result.items[0].needsGapFill, false);
  assert.equal(result.summary.missingTranslationCount, 1);
  assert.equal(result.summary.gapFillRequestCount, 0);
  assert.equal(result.gapFillRequests.length, 0);
});

test('buildConversationArchiveQueryConversationContextResult reuses historical translations when target context is provided', () => {
  const input = {
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageLimit: 20,
    translatedMessageLimit: 20,
    attachmentLimit: 20,
    targetLang: 'zh-CN',
    mode: 'translate'
  };

  const messages = [
    buildMessage({
      messageId: 'msg-1',
      sourceText: 'Hello\r\nworld',
      sourceTextHash: buildConversationTranslationSourceTextHash('Hello\r\nworld'),
      translatedTextLatest: null,
      translatedTargetLangLatest: null
    }),
    buildMessage({
      messageId: 'msg-2',
      sourceText: 'Needs translation',
      sourceTextHash: buildConversationTranslationSourceTextHash('Needs translation'),
      translatedTextLatest: '已有最新译文',
      translatedTargetLangLatest: 'zh-CN'
    })
  ];

  const result = buildConversationArchiveQueryConversationContextResult(
    input,
    buildThread(),
    messages,
    [],
    [
      buildTranslation({
        translationId: 'translation-reuse',
        reuseKey: buildConversationTranslationReuseKey({
          platform: input.platform,
          accountId: input.accountId,
          conversationId: input.conversationId,
          messageId: 'msg-1',
          sourceText: 'Hello\r\nworld',
          targetLang: input.targetLang,
          mode: input.mode
        }),
        translatedText: '你好，世界'
      })
    ]
  );

  assert.equal(result.messages[0].translationResolution, 'reused');
  assert.equal(result.messages[0].resolvedTranslatedText, '你好，世界');
  assert.equal(result.messages[1].translationResolution, 'message_latest');
  assert.equal(result.messages[1].resolvedTranslatedText, '已有最新译文');
  assert.deepEqual(result.summary, {
    messageCount: 2,
    incomingMessageCount: 2,
    outgoingMessageCount: 0,
    translatedMessageCount: 2,
    sourceViewCount: 2,
    translatedViewCount: 2,
    attachmentCount: 0,
    reusedTranslationCount: 1,
    latestTranslationCount: 1,
    missingTranslationCount: 0
  });
  assert.equal(result.translatedView[0].text, '你好，世界');
  assert.equal(result.translatedView[0].lang, 'zh-CN');
  assert.equal(result.translatedView[0].targetLang, 'zh-CN');
  assert.equal(result.translatedView[1].text, '已有最新译文');
  assert.equal(result.translatedView[1].lang, 'zh-CN');
  assert.equal(result.translatedView[1].targetLang, 'zh-CN');
});

test('buildConversationArchiveQueryConversationContextResult preserves source and translated view formatting', () => {
  const input = {
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageLimit: 20,
    translatedMessageLimit: 20,
    attachmentLimit: 20,
    targetLang: 'zh-CN',
    mode: 'translate'
  };
  const result = buildConversationArchiveQueryConversationContextResult(
    input,
    buildThread(),
    [
      buildMessage({
        messageId: 'msg-format-1',
        sourceText: '\nHello 😊\n',
        sourceTextHash: buildConversationTranslationSourceTextHash('\nHello 😊\n'),
        translatedTextLatest: '\n你好 😊\n',
        translatedTargetLangLatest: 'zh-CN'
      })
    ],
    [],
    []
  );

  assert.equal(result.sourceView[0].text, '\nHello 😊\n');
  assert.equal(result.messages[0].resolvedTranslatedText, '\n你好 😊\n');
  assert.equal(result.translatedView[0].text, '\n你好 😊\n');
});

test('buildConversationArchiveQueryConversationContextResult exposes outgoing translated send readback state', () => {
  const input = {
    platform: 'telegram',
    accountId: 'telegram:account-1',
    conversationId: 'conversation-1',
    messageLimit: 20,
    translatedMessageLimit: 20,
    attachmentLimit: 20,
    targetLang: 'en',
    mode: 'translate'
  };

  const result = buildConversationArchiveQueryConversationContextResult(
    input,
    buildThread(),
    [
      buildMessage({
        messageId: 'telegram-message-1',
        clientMessageId: 'client-message-1',
        direction: 'outgoing',
        senderRole: 'self',
        sourceText: '你好，这是归档读回验证',
        sourceTextHash: buildConversationTranslationSourceTextHash('你好，这是归档读回验证'),
        translatedTextLatest: 'Hello, this is an archive readback verification',
        translatedTargetLangLatest: 'en',
        deliveredText: 'Hello, this is an archive readback verification',
        deliveredLang: 'en',
        translationStatusLatest: 'completed',
        deliveryStatusLatest: 'sent',
        sourceLangDetected: 'zh-CN',
        messageState: 'sent'
      })
    ],
    []
  );

  assert.deepEqual(result.summary, {
    messageCount: 1,
    incomingMessageCount: 0,
    outgoingMessageCount: 1,
    translatedMessageCount: 1,
    sourceViewCount: 1,
    translatedViewCount: 1,
    attachmentCount: 0,
    reusedTranslationCount: 0,
    latestTranslationCount: 1,
    missingTranslationCount: 0
  });

  assert.equal(result.messages[0].sourceText, '你好，这是归档读回验证');
  assert.equal(result.messages[0].translatedTextLatest, 'Hello, this is an archive readback verification');
  assert.equal(result.messages[0].deliveredText, 'Hello, this is an archive readback verification');
  assert.equal(result.messages[0].deliveredLang, 'en');
  assert.equal(result.messages[0].translationStatusLatest, 'completed');
  assert.equal(result.messages[0].deliveryStatusLatest, 'sent');
  assert.equal(result.messages[0].translationResolution, 'message_latest');
  assert.equal(result.messages[0].resolvedTranslatedText, 'Hello, this is an archive readback verification');
  assert.equal(result.sourceView[0].text, '你好，这是归档读回验证');
  assert.equal(result.sourceView[0].lang, 'zh-CN');
  assert.equal(result.translatedView[0].text, 'Hello, this is an archive readback verification');
  assert.equal(result.translatedView[0].lang, 'en');
  assert.equal(result.translatedView[0].targetLang, 'en');
});
