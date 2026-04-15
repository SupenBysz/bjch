'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { createPrivateModeOutboxRuntime } = require('../dist/private-mode-outbox-runtime.js');

test('private-mode outbox runtime persists and reloads durable state from userData path', async () => {
  const userDataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'kt4-private-outbox-'));
  const runtime = createPrivateModeOutboxRuntime({ userDataPath });

  assert.equal(runtime.loadInitialState(), undefined);

  const persistedState = {
    version: 1,
    runtimeMode: 'private',
    sendGatePolicy: {
      mode: 'strict',
      requireTranslationBeforeSend: true,
      blockOnHighRisk: true,
      notifyOnRisk: true
    },
    policySource: 'service-context',
    mirrorIntents: [
      {
        intentId: 'mirror:event-1',
        eventId: 'event-1',
        conversationId: 'conversation-1',
        platform: 'telegram',
        accountId: 'account-1',
        createdAt: '2026-04-15T12:00:00.000Z',
        conversationEvent: {
          eventId: 'event-1',
          conversationId: 'conversation-1',
          platform: 'telegram',
          accountId: 'account-1',
          eventType: 'message.incoming',
          seq: 1,
          occurredAt: '2026-04-15T12:00:00.000Z',
          payload: {}
        },
        status: 'failed',
        recoverable: true,
        confirmationId: 'cfm-event-1',
        confirmedAt: '2026-04-15T12:00:01.000Z'
      }
    ],
    riskIntents: [],
    notificationIntents: [],
    strictBlockCount: 1,
    lastBlockedReason: 'high_risk_blocked'
  };

  await runtime.persist(persistedState);

  const reloadedRuntime = createPrivateModeOutboxRuntime({ userDataPath });
  const reloadedState = reloadedRuntime.loadInitialState();
  assert.ok(reloadedState);
  assert.equal(reloadedState.runtimeMode, 'private');
  assert.equal(reloadedState.mirrorIntents.length, 1);
  assert.equal(reloadedState.mirrorIntents[0].status, 'failed');
  assert.equal(reloadedState.mirrorIntents[0].recoverable, true);
  assert.equal(reloadedState.mirrorIntents[0].confirmationId, 'cfm-event-1');
  assert.equal(reloadedState.mirrorIntents[0].confirmedAt, '2026-04-15T12:00:01.000Z');
  assert.equal(reloadedState.strictBlockCount, 1);
  assert.equal(reloadedState.lastBlockedReason, 'high_risk_blocked');
});
