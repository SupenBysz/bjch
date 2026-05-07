'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  prepareOutgoingMessageWithTranslation
} = require('../dist/outgoing-translation-gated-send.js');

function createRequest(overrides = {}) {
  return {
    platform: 'telegram',
    viewId: 'view-1',
    accountId: 'account-1',
    occurredAt: '2026-04-11T09:00:00.000Z',
    conversationId: 'conversation-1',
    clientMessageId: 'client-1',
    sourceText: '你好',
    sourceMode: 'auto',
    targetLang: 'en',
    provider: 'google-local',
    ...overrides
  };
}

function createHarness(overrides = {}) {
  const events = [];
  const gateEvents = [];
  let seq = 100;
  let timeIndex = 0;
  const times = [
    '2026-04-11T09:00:00.000Z',
    '2026-04-11T09:00:01.000Z',
    '2026-04-11T09:00:02.000Z',
    '2026-04-11T09:00:03.000Z',
    '2026-04-11T09:00:04.000Z',
    '2026-04-11T09:00:05.000Z'
  ];

  return {
    events,
    gateEvents,
    options: {
      provider: 'google-local',
      async appendEvent(event) {
        events.push(event);
      },
      async translate(request) {
        return {
          requestId: request.requestId,
          translatedText: 'hello',
          detectedSourceLang: 'zh-CN',
          contextUsed: false,
          usage: {
            sourceCharCount: request.text.length,
            resultCharCount: 5,
            billableCharCount: 0,
            provider: 'google-local',
            mode: request.mode,
            latencyMs: 1,
            success: true
          }
        };
      },
      async decideSendGate(event) {
        gateEvents.push(event);
        return {
          allowed: true,
          mode: 'assist'
        };
      },
      now() {
        return times[timeIndex++] ?? '2026-04-11T09:00:06.000Z';
      },
      nextSeq() {
        seq += 1;
        return seq;
      },
      ...overrides
    }
  };
}

test('prepareOutgoingMessageWithTranslation archives draft, translation, preflight and returns sendText', async () => {
  const harness = createHarness();

  const result = await prepareOutgoingMessageWithTranslation({
    request: createRequest(),
    ...harness.options
  });

  assert.deepEqual(
    harness.events.map((event) => event.eventType),
    [
      'message.outgoing.draft',
      'translation.requested',
      'translation.completed',
      'message.outgoing.preflight'
    ]
  );
  assert.equal(harness.events[0].payload.text, '你好');
  assert.equal(harness.events[1].messageId, 'client-1');
  assert.equal(harness.events[1].payload.sourceLang, 'auto');
  assert.equal(harness.events[2].payload.translatedText, 'hello');
  assert.equal(harness.events[2].payload.translationPurpose, 'outgoing_prepare');
  assert.equal(harness.events[3].payload.sendText, 'hello');
  assert.equal(harness.events[3].payload.deliveryStatus, 'preflight');
  assert.deepEqual(harness.events[3].payload.sendGateDecision, {
    allowed: true,
    mode: 'assist'
  });

  assert.equal(harness.gateEvents.length, 1);
  assert.equal(harness.gateEvents[0].eventType, 'message.outgoing.preflight');
  assert.equal(harness.gateEvents[0].payload.translationStatus, 'completed');

  assert.deepEqual(result, {
    allowed: true,
    mode: 'assist',
    clientMessageId: 'client-1',
    sourceText: '你好',
    translatedText: 'hello',
    sendText: 'hello',
    requestedSourceLang: undefined,
    detectedSourceLang: 'zh-CN',
    targetLang: 'en',
    provider: 'google-local',
    translationId: 'outgoing-prepare:telegram:account-1:conversation-1:client-1:translation:completed'
  });
});

test('prepareOutgoingMessageWithTranslation blocks and archives failed attempt when target language is missing', async () => {
  const harness = createHarness({
    async translate() {
      throw new Error('translate should not run');
    }
  });

  const result = await prepareOutgoingMessageWithTranslation({
    request: createRequest({ targetLang: undefined }),
    ...harness.options
  });

  assert.deepEqual(
    harness.events.map((event) => event.eventType),
    ['message.outgoing.draft', 'message.outgoing.failed']
  );
  assert.equal(harness.events[1].payload.failureStage, 'validation');
  assert.equal(harness.events[1].payload.reasonCode, 'missing_customer_language');
  assert.equal(result.allowed, false);
  assert.equal(result.reasonCode, 'missing_customer_language');
  assert.equal(harness.gateEvents.length, 0);
});

test('prepareOutgoingMessageWithTranslation blocks and archives failed attempt when translation fails', async () => {
  const harness = createHarness({
    async translate() {
      throw new Error('provider unavailable');
    }
  });

  const result = await prepareOutgoingMessageWithTranslation({
    request: createRequest(),
    ...harness.options
  });

  assert.deepEqual(
    harness.events.map((event) => event.eventType),
    ['message.outgoing.draft', 'translation.requested', 'message.outgoing.failed']
  );
  assert.equal(harness.events[2].payload.failureStage, 'translation');
  assert.equal(harness.events[2].payload.reasonCode, 'translation_failed');
  assert.equal(result.allowed, false);
  assert.equal(result.reasonCode, 'translation_failed');
  assert.equal(result.message, 'provider unavailable');
  assert.equal(harness.gateEvents.length, 0);
});

test('prepareOutgoingMessageWithTranslation blocks and archives failed attempt when send gate blocks', async () => {
  const harness = createHarness({
    async decideSendGate(event) {
      harness.gateEvents.push(event);
      return {
        allowed: false,
        mode: 'strict',
        reasonCode: 'high_risk_blocked',
        message: 'blocked by policy'
      };
    }
  });

  const result = await prepareOutgoingMessageWithTranslation({
    request: createRequest(),
    ...harness.options
  });

  assert.deepEqual(
    harness.events.map((event) => event.eventType),
    [
      'message.outgoing.draft',
      'translation.requested',
      'translation.completed',
      'message.outgoing.failed'
    ]
  );
  assert.equal(harness.events[3].payload.failureStage, 'send_gate');
  assert.equal(harness.events[3].payload.reasonCode, 'high_risk_blocked');
  assert.equal(harness.events[3].payload.translatedText, 'hello');
  assert.equal(result.allowed, false);
  assert.equal(result.mode, 'strict');
  assert.equal(result.reasonCode, 'high_risk_blocked');
  assert.equal(result.translatedText, 'hello');
  assert.equal(harness.gateEvents.length, 1);
});

test('prepareOutgoingMessageWithTranslation reuses prepared preview translation when it matches current request', async () => {
  let translateCallCount = 0;
  const harness = createHarness({
    async translate() {
      translateCallCount += 1;
      throw new Error('translate should not run when preview hint matches');
    }
  });

  const result = await prepareOutgoingMessageWithTranslation({
    request: createRequest({
      preparedTranslation: {
        sourceText: '你好',
        translatedText: 'hello from preview',
        detectedSourceLang: 'zh-CN',
        targetLang: 'en',
        provider: 'google-local'
      }
    }),
    ...harness.options
  });

  assert.equal(translateCallCount, 0);
  assert.deepEqual(
    harness.events.map((event) => event.eventType),
    ['message.outgoing.draft', 'translation.completed', 'message.outgoing.preflight']
  );
  assert.equal(harness.events[1].payload.translatedText, 'hello from preview');
  assert.equal(harness.events[1].payload.previewReused, true);
  assert.equal(harness.events[1].payload.translationRequested, undefined);
  assert.equal(harness.events[1].payload.contextDigest, 'preview-reuse');
  assert.equal(result.allowed, true);
  assert.equal(result.translatedText, 'hello from preview');
  assert.equal(result.sendText, 'hello from preview');
});

test('prepareOutgoingMessageWithTranslation requires execution credential for AI prepared preview', async () => {
  let translateCallCount = 0;
  const harness = createHarness({
    provider: 'ai-context',
    async translate(request) {
      translateCallCount += 1;
      return {
        requestId: request.requestId,
        translatedText: 'hello from canonical dispatch',
        detectedSourceLang: 'zh-CN',
        contextUsed: true,
        usage: {
          sourceCharCount: request.text.length,
          contextCharCount: 0,
          resultCharCount: 29,
          billableCharCount: request.text.length,
          chargedCharCount: request.text.length,
          provider: 'ai-context',
          mode: request.mode,
          latencyMs: 1,
          success: true,
          billingStatus: 'charged',
          usageVersion: 'translation-usage-v1',
          executionSide: 'server'
        }
      };
    }
  });

  const result = await prepareOutgoingMessageWithTranslation({
    request: createRequest({
      provider: 'ai-context',
      preparedTranslation: {
        sourceText: '你好',
        translatedText: 'hello from ai preview',
        detectedSourceLang: 'zh-CN',
        targetLang: 'en',
        provider: 'ai-context'
      }
    }),
    ...harness.options
  });

  assert.equal(translateCallCount, 1);
  assert.equal(harness.events[1].eventType, 'translation.requested');
  assert.equal(harness.events[2].payload.translatedText, 'hello from canonical dispatch');
  assert.equal(harness.events[2].payload.previewReused, undefined);
  assert.equal(result.allowed, true);
  assert.equal(result.translatedText, 'hello from canonical dispatch');
});

test('prepareOutgoingMessageWithTranslation reuses AI prepared preview with valid execution credential', async () => {
  let translateCallCount = 0;
  const harness = createHarness({
    provider: 'ai-context',
    async translate() {
      translateCallCount += 1;
      throw new Error('translate should not run when ai preview credential is valid');
    }
  });

  const result = await prepareOutgoingMessageWithTranslation({
    request: createRequest({
      provider: 'ai-context',
      preparedTranslation: {
        sourceText: '你好',
        translatedText: 'hello from ai preview',
        detectedSourceLang: 'zh-CN',
        targetLang: 'en',
        provider: 'ai-context',
        translationId: 'ai-preview-1:completed',
        mode: 'refine_translate',
        billingStatus: 'charged',
        billingLedgerId: 'ledger-1',
        usageVersion: 'translation-usage-v1',
        executionSide: 'server',
        billableCharCount: 2,
        chargedCharCount: 2,
        requestFingerprint: 'fingerprint-1'
      }
    }),
    ...harness.options
  });

  assert.equal(translateCallCount, 0);
  assert.deepEqual(
    harness.events.map((event) => event.eventType),
    ['message.outgoing.draft', 'translation.completed', 'message.outgoing.preflight']
  );
  assert.equal(harness.events[1].payload.previewReused, true);
  assert.equal(harness.events[1].payload.translationId, undefined);
  assert.equal(harness.events[1].payload.billingStatus, 'charged');
  assert.equal(harness.events[1].payload.billingLedgerId, 'ledger-1');
  assert.equal(harness.events[1].payload.usageVersion, 'translation-usage-v1');
  assert.equal(harness.events[1].payload.credentialTranslationId, 'ai-preview-1:completed');
  assert.equal(result.allowed, true);
  assert.equal(result.translationId, 'outgoing-prepare:telegram:account-1:conversation-1:client-1:translation:completed');
  assert.equal(result.billingStatus, 'charged');
  assert.equal(result.billingLedgerId, 'ledger-1');
  assert.equal(result.translatedText, 'hello from ai preview');
});

test('prepareOutgoingMessageWithTranslation keeps generated event IDs HTTP-header safe for unicode conversations', async () => {
  const harness = createHarness();

  const result = await prepareOutgoingMessageWithTranslation({
    request: createRequest({
      accountId: '+852 5345 5977',
      conversationId: 'whatsapp:技术小组协同',
      clientMessageId: '客户消息-1'
    }),
    ...harness.options
  });

  const ids = [
    result.translationId,
    ...harness.events.map((event) => event.eventId),
    ...harness.events.map((event) => event.payload.requestId).filter(Boolean)
  ];

  for (const id of ids) {
    assert.match(id, /^[\x20-\x7e]+$/);
    assert.doesNotMatch(id, /技术|客户/);
  }
});
