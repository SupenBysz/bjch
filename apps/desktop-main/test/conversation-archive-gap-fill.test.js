'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  buildConversationArchiveGapFillTranslationRequests
} = require('../dist/conversation-archive-gap-fill.js');

test('buildConversationArchiveGapFillTranslationRequests only emits incoming missing translations and keeps context', () => {
  const result = {
    input: {
      platform: 'telegram',
      accountId: 'account-1',
      conversationId: 'conversation-1',
      recentMessageLimit: 20,
      targetLang: 'zh-CN',
      mode: 'translate'
    },
    recentMessages: [
      {
        messageId: 'm3',
        direction: 'incoming',
        sourceText: 'Need the latest quote',
        sourceTextHash: 'hash-m3',
        sourceLangDetected: 'en-US',
        sentAt: '2026-04-08T08:00:03.000Z',
        updatedAt: '2026-04-08T08:00:03.000Z'
      },
      {
        messageId: 'm2',
        direction: 'outgoing',
        sourceText: 'Sure, give me a second',
        sourceTextHash: 'hash-m2',
        sourceLangDetected: 'zh-CN',
        sentAt: '2026-04-08T08:00:02.000Z',
        updatedAt: '2026-04-08T08:00:02.000Z'
      },
      {
        messageId: 'm1',
        direction: 'incoming',
        sourceText: 'Hello there',
        sourceTextHash: 'hash-m1',
        sourceLangDetected: 'en-US',
        sentAt: '2026-04-08T08:00:01.000Z',
        updatedAt: '2026-04-08T08:00:01.000Z'
      }
    ],
    historicalTranslations: [],
    items: [],
    gapFillRequests: [
      {
        platform: 'telegram',
        accountId: 'account-1',
        conversationId: 'conversation-1',
        messageId: 'm3',
        sourceText: 'Need the latest quote',
        sourceTextHash: 'hash-m3',
        sourceLangDetected: 'en-US',
        targetLang: 'zh-CN',
        mode: 'translate',
        reuseKey: {
          platform: 'telegram',
          accountId: 'account-1',
          conversationId: 'conversation-1',
          messageId: 'm3',
          sourceTextHash: 'hash-m3',
          targetLang: 'zh-CN',
          mode: 'translate'
        }
      }
    ]
  };

  const requests = buildConversationArchiveGapFillTranslationRequests({
    result,
    conversationTitle: 'Customer Chat'
  });

  assert.equal(requests.length, 1);
  assert.equal(requests[0].messageId, 'm3');
  assert.equal(requests[0].sourceLang, 'en-US');
  assert.equal(requests[0].targetLang, 'zh-CN');
  assert.deepEqual(requests[0].contextMessages, [
    '会话：Customer Chat',
    'Hello there',
    'Sure, give me a second'
  ]);
  assert.match(requests[0].requestId, /^archive-gap-fill:telegram:account-1:conversation-1:m3:/);
}
);
