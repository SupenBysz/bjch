'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { createPrivateModeModuleSkeleton } = require('../dist/index.js');

function createEvent(overrides = {}) {
  return {
    eventId: 'event-1',
    conversationId: 'conversation-1',
    platform: 'telegram',
    accountId: 'account-1',
    eventType: 'message.incoming',
    seq: 1,
    occurredAt: '2026-04-15T09:00:00.000Z',
    payload: {},
    ...overrides
  };
}

function createConfirmation(overrides = {}) {
  return {
    confirmationId: 'cfm-test-001',
    confirmedAt: '2026-04-15T09:01:00.000Z',
    ...overrides
  };
}

test('flushPending recovers failed mirror dispatches after a transient failure', async () => {
  let calls = 0;
  const module = createPrivateModeModuleSkeleton({
    runtimeMode: 'private',
    sendGatePolicy: {
      mode: 'strict',
      requireTranslationBeforeSend: true,
      blockOnHighRisk: true,
      notifyOnRisk: true
    },
    async onMirrorIntentQueued() {
      calls += 1;
      if (calls === 1) {
        throw new Error('temporary_private_sink_unavailable');
      }
      return createConfirmation({
        confirmationId: 'cfm-recovered-001',
        confirmedAt: '2026-04-15T09:02:00.000Z'
      });
    }
  });

  await module.ingest(createEvent());

  const failedSnapshot = await module.snapshot();
  assert.equal(failedSnapshot.mirrorIntentCount, 1);
  assert.equal(failedSnapshot.mirrorFailedCount, 1);
  assert.equal(failedSnapshot.recoverableIntentCount, 1);
  assert.equal(failedSnapshot.lastMirrorIntent?.status, 'failed');
  assert.equal(failedSnapshot.lastMirrorIntent?.recoverable, true);
  assert.equal(failedSnapshot.lastMirrorIntent?.attemptCount, 1);
  assert.match(failedSnapshot.lastMirrorIntent?.lastError ?? '', /temporary_private_sink_unavailable/);

  const flushResult = await module.flushPending();
  assert.deepEqual(
    {
      attempted: flushResult.attempted,
      sent: flushResult.sent,
      failed: flushResult.failed,
      recovered: flushResult.recovered,
      recoverable: flushResult.recoverable
    },
    {
      attempted: 1,
      sent: 1,
      failed: 0,
      recovered: 1,
      recoverable: 0
    }
  );

  const recoveredSnapshot = await module.snapshot();
  assert.equal(recoveredSnapshot.mirrorSentCount, 1);
  assert.equal(recoveredSnapshot.mirrorFailedCount, 0);
  assert.equal(recoveredSnapshot.recoverableIntentCount, 0);
  assert.ok(recoveredSnapshot.lastDispatchFlushAt);
  assert.ok(recoveredSnapshot.lastRecoveryAt);
  assert.equal(recoveredSnapshot.lastMirrorIntent?.status, 'sent');
  assert.equal(recoveredSnapshot.lastMirrorIntent?.confirmationId, 'cfm-recovered-001');
  assert.equal(recoveredSnapshot.lastMirrorIntent?.confirmedAt, '2026-04-15T09:02:00.000Z');
  assert.equal(recoveredSnapshot.lastMirrorIntent?.attemptCount, 2);
  assert.equal(recoveredSnapshot.lastMirrorIntent?.recoverable, false);
  assert.ok(recoveredSnapshot.lastMirrorIntent?.lastRecoveredAt);
});

test('strict send gate records proof state when high risk blocks outgoing preflight', async () => {
  const module = createPrivateModeModuleSkeleton({
    runtimeMode: 'private',
    sendGatePolicy: {
      mode: 'strict',
      requireTranslationBeforeSend: true,
      blockOnHighRisk: true,
      notifyOnRisk: true
    },
    async onRiskIntentQueued() {
      return createConfirmation({
        confirmationId: 'cfm-risk-001',
        confirmedAt: '2026-04-15T09:03:00.000Z'
      });
    },
    async onNotificationIntentQueued() {
      return createConfirmation({
        confirmationId: 'cfm-notify-001',
        confirmedAt: '2026-04-15T09:03:01.000Z'
      });
    }
  });

  const decision = await module.decideSendGate(
    createEvent({
      eventType: 'message.outgoing.preflight',
      payload: {
        translatedText: 'hello',
        translationStatus: 'completed',
        riskSeverity: 'high',
        ruleId: 'rule-1'
      }
    })
  );

  assert.equal(decision.allowed, false);
  assert.equal(decision.mode, 'strict');
  assert.equal(decision.reasonCode, 'high_risk_blocked');

  const snapshot = await module.snapshot();
  assert.equal(snapshot.strictBlockCount, 1);
  assert.equal(snapshot.lastBlockedReason, 'high_risk_blocked');
  assert.ok(snapshot.lastStrictDecisionAt);
  assert.equal(snapshot.riskIntentCount, 1);
  assert.equal(snapshot.notificationIntentCount, 1);
  assert.equal(snapshot.riskSentCount, 1);
  assert.equal(snapshot.notificationSentCount, 1);
});

test('applyServiceContext clears context errors and preserves service-backed policy in snapshot', async () => {
  const module = createPrivateModeModuleSkeleton({
    runtimeMode: 'official',
    sendGatePolicy: {
      mode: 'assist',
      requireTranslationBeforeSend: false,
      blockOnHighRisk: false,
      notifyOnRisk: false
    }
  });

  await module.recordServiceContextError('private_session_context_failed');
  await module.applyServiceContext({
    tenantId: 'tenant-1',
    tenantSlug: 'customer-1',
    runtimeMode: 'private',
    privateEnabled: true,
    privateModePolicy: {
      sendGate: {
        mode: 'strict',
        requireTranslationBeforeSend: true,
        blockOnHighRisk: true,
        notifyOnRisk: true
      }
    }
  });

  const snapshot = await module.snapshot();
  assert.equal(snapshot.runtimeMode, 'private');
  assert.equal(snapshot.policySource, 'service-context');
  assert.equal(snapshot.sendGatePolicy.mode, 'strict');
  assert.equal(snapshot.serviceContext?.tenantId, 'tenant-1');
  assert.equal(snapshot.serviceContext?.tenantSlug, 'customer-1');
  assert.equal(snapshot.serviceContextLastError, undefined);
});

test('module hydrates persisted recoverable intents and replays them after restart', async () => {
  const persistedStates = [];
  const module = createPrivateModeModuleSkeleton({
    runtimeMode: 'official',
    sendGatePolicy: {
      mode: 'assist',
      requireTranslationBeforeSend: false,
      blockOnHighRisk: false,
      notifyOnRisk: false
    },
    initialState: {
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
          intentId: 'mirror:event-restart',
          eventId: 'event-restart',
          conversationId: 'conversation-1',
          platform: 'telegram',
          accountId: 'account-1',
          createdAt: '2026-04-15T09:00:00.000Z',
          conversationEvent: createEvent({
            eventId: 'event-restart',
            occurredAt: '2026-04-15T09:00:00.000Z'
          }),
          status: 'failed',
          recoverable: true,
          attemptCount: 1,
          lastError: 'temporary_private_sink_unavailable'
        }
      ],
      riskIntents: [],
      notificationIntents: [],
      strictBlockCount: 1,
      lastBlockedReason: 'high_risk_blocked'
    },
    async onPersistState(state) {
      persistedStates.push(state);
    },
    async onMirrorIntentQueued() {
      return createConfirmation({
        confirmationId: 'cfm-restart-001',
        confirmedAt: '2026-04-15T09:04:00.000Z'
      });
    }
  });

  const initialSnapshot = await module.snapshot();
  assert.equal(initialSnapshot.loadedFromPersistence, true);
  assert.equal(initialSnapshot.durableOutboxEnabled, true);
  assert.equal(initialSnapshot.recoverableIntentCount, 1);
  assert.equal(initialSnapshot.strictBlockCount, 1);
  assert.equal(initialSnapshot.lastBlockedReason, 'high_risk_blocked');

  const flushResult = await module.flushPending();
  assert.equal(flushResult.recovered, 1);

  const recoveredSnapshot = await module.snapshot();
  assert.equal(recoveredSnapshot.mirrorSentCount, 1);
  assert.equal(recoveredSnapshot.recoverableIntentCount, 0);
  assert.ok(recoveredSnapshot.lastPersistedAt);
  assert.equal(recoveredSnapshot.lastPersistenceError, undefined);
  assert.equal(persistedStates.at(-1).mirrorIntents[0].status, 'sent');
  assert.equal(persistedStates.at(-1).mirrorIntents[0].confirmationId, 'cfm-restart-001');
  assert.equal(persistedStates.at(-1).mirrorIntents[0].confirmedAt, '2026-04-15T09:04:00.000Z');
});

test('module persists queued then failed mirror state through persistence adapter', async () => {
  const persistedStates = [];
  const module = createPrivateModeModuleSkeleton({
    runtimeMode: 'private',
    sendGatePolicy: {
      mode: 'strict',
      requireTranslationBeforeSend: true,
      blockOnHighRisk: true,
      notifyOnRisk: true
    },
    async onPersistState(state) {
      persistedStates.push(state);
    },
    async onMirrorIntentQueued() {
      throw new Error('temporary_private_sink_unavailable');
    }
  });

  await module.ingest(createEvent({ eventId: 'event-persist' }));

  assert.ok(persistedStates.length >= 2);
  assert.equal(persistedStates[0].mirrorIntents[0].status, 'queued');
  assert.equal(persistedStates.at(-1).mirrorIntents[0].status, 'failed');
  assert.equal(persistedStates.at(-1).mirrorIntents[0].recoverable, true);
});

test('module replays sent intents without confirmation proof after restart', async () => {
  const module = createPrivateModeModuleSkeleton({
    runtimeMode: 'official',
    sendGatePolicy: {
      mode: 'assist',
      requireTranslationBeforeSend: false,
      blockOnHighRisk: false,
      notifyOnRisk: false
    },
    initialState: {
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
          intentId: 'mirror:event-unconfirmed',
          eventId: 'event-unconfirmed',
          conversationId: 'conversation-1',
          platform: 'telegram',
          accountId: 'account-1',
          createdAt: '2026-04-15T09:05:00.000Z',
          conversationEvent: createEvent({
            eventId: 'event-unconfirmed',
            occurredAt: '2026-04-15T09:05:00.000Z'
          }),
          status: 'sent',
          attemptCount: 1
        }
      ],
      riskIntents: [],
      notificationIntents: [],
      strictBlockCount: 0
    },
    async onMirrorIntentQueued() {
      return createConfirmation({
        confirmationId: 'cfm-unconfirmed-001',
        confirmedAt: '2026-04-15T09:06:00.000Z'
      });
    }
  });

  const initialSnapshot = await module.snapshot();
  assert.equal(initialSnapshot.pendingIntentCount, 1);
  assert.equal(initialSnapshot.lastMirrorIntent?.confirmedAt, undefined);

  const flushResult = await module.flushPending();
  assert.equal(flushResult.attempted, 1);
  assert.equal(flushResult.sent, 1);

  const snapshot = await module.snapshot();
  assert.equal(snapshot.pendingIntentCount, 0);
  assert.equal(snapshot.lastMirrorIntent?.confirmationId, 'cfm-unconfirmed-001');
  assert.equal(snapshot.lastMirrorIntent?.confirmedAt, '2026-04-15T09:06:00.000Z');
});
