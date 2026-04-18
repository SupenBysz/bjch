import type { ConversationEventV1, PrivateSessionContextV1, SendGateDecisionV1 } from '@kt4/contracts';
import type {
  PrivateMirrorIntentV1,
  PrivateModePersistedStateV1,
  PrivateNotificationIntentV1,
  PrivatePolicySourceV1,
  PrivateRiskIntentV1,
  PrivateRiskSeverityV1,
  PrivateRuntimeModeV1,
  PrivateSendGatePolicyV1,
  PrivateServiceContextStateV1
} from './models';

export interface PrivateModeFlushResult {
  attempted: number;
  sent: number;
  failed: number;
  recovered: number;
  recoverable: number;
  pending: number;
  lastError?: string;
}

export interface PrivateModeSnapshot {
  runtimeMode: PrivateRuntimeModeV1;
  sendGatePolicy: PrivateSendGatePolicyV1;
  policySource: PrivatePolicySourceV1;
  durableOutboxEnabled: boolean;
  loadedFromPersistence: boolean;
  mirrorIntentCount: number;
  mirrorSentCount: number;
  mirrorFailedCount: number;
  riskIntentCount: number;
  riskSentCount: number;
  riskFailedCount: number;
  notificationIntentCount: number;
  notificationSentCount: number;
  notificationFailedCount: number;
  pendingIntentCount: number;
  recoverableIntentCount: number;
  strictBlockCount: number;
  lastStrictDecisionAt?: string;
  lastDispatchFlushAt?: string;
  lastRecoveryAt?: string;
  lastRecoveryError?: string;
  lastPersistedAt?: string;
  lastPersistenceError?: string;
  serviceContext?: PrivateServiceContextStateV1;
  serviceContextLastError?: string;
  lastMirrorIntent?: PrivateMirrorIntentV1;
  lastRiskIntent?: PrivateRiskIntentV1;
  lastNotificationIntent?: PrivateNotificationIntentV1;
  lastBlockedReason?: string;
}

export interface PrivateModeModule {
  ingest(event: ConversationEventV1): Promise<void>;
  decideSendGate(event: ConversationEventV1): Promise<SendGateDecisionV1>;
  flushPending(): Promise<PrivateModeFlushResult>;
  applyServiceContext(context: PrivateSessionContextV1): Promise<void>;
  recordServiceContextError(message: string): Promise<void>;
  snapshot(): Promise<PrivateModeSnapshot>;
}

export interface PrivateModeModuleOptions {
  runtimeMode: PrivateRuntimeModeV1;
  sendGatePolicy: PrivateSendGatePolicyV1;
  initialState?: PrivateModePersistedStateV1;
  mirrorConversationEvents?: boolean;
  onPersistState?: (state: PrivateModePersistedStateV1) => Promise<void> | void;
  onMirrorIntentQueued?: (intent: PrivateMirrorIntentV1) => Promise<PrivateDispatchConfirmation | void> | PrivateDispatchConfirmation | void;
  onRiskIntentQueued?: (intent: PrivateRiskIntentV1) => Promise<PrivateDispatchConfirmation | void> | PrivateDispatchConfirmation | void;
  onNotificationIntentQueued?: (intent: PrivateNotificationIntentV1) => Promise<PrivateDispatchConfirmation | void> | PrivateDispatchConfirmation | void;
}

export interface PrivateDispatchConfirmation {
  confirmationId: string;
  confirmedAt: string;
}

const MIRRORABLE_EVENT_TYPES = new Set<ConversationEventV1['eventType']>([
  'message.incoming',
  'message.outgoing.sent',
  'message.deleted',
  'message.edited',
  'translation.completed'
]);

export function createPrivateModeModuleSkeleton(options: PrivateModeModuleOptions): PrivateModeModule {
  const mirrorIntents: PrivateMirrorIntentV1[] = [];
  const riskIntents: PrivateRiskIntentV1[] = [];
  const notificationIntents: PrivateNotificationIntentV1[] = [];
  const localDefaultPolicy = options.sendGatePolicy;
  let runtimeMode = options.runtimeMode;
  let sendGatePolicy = options.sendGatePolicy;
  let policySource: PrivatePolicySourceV1 = 'local-default';
  let durableOutboxEnabled = Boolean(options.onPersistState);
  let loadedFromPersistence = false;
  let serviceContext: PrivateServiceContextStateV1 | undefined;
  let serviceContextLastError: string | undefined;
  let lastBlockedReason: string | undefined;
  let strictBlockCount = 0;
  let lastStrictDecisionAt: string | undefined;
  let lastDispatchFlushAt: string | undefined;
  let lastRecoveryAt: string | undefined;
  let lastRecoveryError: string | undefined;
  let lastPersistedAt: string | undefined;
  let lastPersistenceError: string | undefined;
  let inflightFlush: Promise<PrivateModeFlushResult> | null = null;
  let inflightPersist: Promise<void> | null = null;

  function createIntentId(prefix: string, eventId: string) {
    return `${prefix}:${eventId}`;
  }

  function isoNow() {
    return new Date().toISOString();
  }

  function normalizeRiskSeverity(raw: unknown): PrivateRiskSeverityV1 | undefined {
    if (raw === 'low' || raw === 'medium' || raw === 'high' || raw === 'critical') {
      return raw;
    }
    return undefined;
  }

  function buildDecision(reasonCode: string, message: string): SendGateDecisionV1 {
    lastBlockedReason = reasonCode;
    if (sendGatePolicy.mode === 'strict') {
      strictBlockCount += 1;
      lastStrictDecisionAt = isoNow();
      return {
        allowed: false,
        mode: sendGatePolicy.mode,
        reasonCode,
        message
      };
    }

    return {
      allowed: true,
      mode: sendGatePolicy.mode,
      reasonCode,
      message
    };
  }

  function resolveRuntimeModeFromContext(context: PrivateSessionContextV1): PrivateRuntimeModeV1 {
    return context.privateEnabled && context.runtimeMode === 'private' ? 'private' : 'official';
  }

  function clonePersistedState(state: PrivateModePersistedStateV1): PrivateModePersistedStateV1 {
    return JSON.parse(JSON.stringify(state)) as PrivateModePersistedStateV1;
  }

  function buildPersistedState(): PrivateModePersistedStateV1 {
    return clonePersistedState({
      version: 1,
      runtimeMode,
      sendGatePolicy,
      policySource,
      mirrorIntents,
      riskIntents,
      notificationIntents,
      strictBlockCount,
      lastStrictDecisionAt,
      lastDispatchFlushAt,
      lastRecoveryAt,
      lastRecoveryError,
      serviceContext,
      serviceContextLastError,
      lastBlockedReason
    });
  }

  function hydratePersistedState(state?: PrivateModePersistedStateV1) {
    if (!state || state.version !== 1) {
      return;
    }

    loadedFromPersistence = true;
    runtimeMode = state.runtimeMode;
    sendGatePolicy = state.sendGatePolicy;
    policySource = state.policySource;
    mirrorIntents.push(...clonePersistedState(state).mirrorIntents);
    riskIntents.push(...clonePersistedState(state).riskIntents);
    notificationIntents.push(...clonePersistedState(state).notificationIntents);
    strictBlockCount = state.strictBlockCount;
    lastStrictDecisionAt = state.lastStrictDecisionAt;
    lastDispatchFlushAt = state.lastDispatchFlushAt;
    lastRecoveryAt = state.lastRecoveryAt;
    lastRecoveryError = state.lastRecoveryError;
    serviceContext = state.serviceContext;
    serviceContextLastError = state.serviceContextLastError;
    lastBlockedReason = state.lastBlockedReason;
  }

  async function persistStateSnapshot() {
    if (!options.onPersistState) {
      return;
    }

    const state = buildPersistedState();
    inflightPersist = (inflightPersist ?? Promise.resolve())
      .catch(() => undefined)
      .then(async () => {
        try {
          await options.onPersistState?.(state);
          lastPersistedAt = isoNow();
          lastPersistenceError = undefined;
        } catch (error) {
          lastPersistenceError = error instanceof Error ? error.message : 'private_mode_persist_failed';
        }
      });

    await inflightPersist;
  }

  hydratePersistedState(options.initialState);

  function countPending(intents: Array<{ status: 'queued' | 'sent' | 'failed' }>) {
    return intents.filter((intent) => {
      const candidate = intent as { status: 'queued' | 'sent' | 'failed'; confirmedAt?: string };
      return !candidate.confirmedAt && (candidate.status === 'queued' || candidate.status === 'sent');
    }).length;
  }

  function countRecoverable(intents: Array<{ status: 'queued' | 'sent' | 'failed'; recoverable?: boolean }>) {
    return intents.filter((intent) => intent.status === 'failed' && intent.recoverable).length;
  }

  function markAttempt(intent: {
    attemptCount?: number;
    lastAttemptAt?: string;
    recoverable?: boolean;
  }) {
    intent.attemptCount = (intent.attemptCount ?? 0) + 1;
    intent.lastAttemptAt = isoNow();
    intent.recoverable = false;
  }

  function markDispatchSuccess(intent: {
    status: 'queued' | 'sent' | 'failed';
    confirmationId?: string;
    confirmedAt?: string;
    lastError?: string;
    lastSuccessAt?: string;
    lastRecoveredAt?: string;
    recoverable?: boolean;
    attemptCount?: number;
  }, confirmation?: PrivateDispatchConfirmation) {
    if (!confirmation?.confirmationId || !confirmation.confirmedAt) {
      markDispatchFailure(intent, new Error('private_confirmation_missing'), 'private_confirmation_missing');
      return;
    }

    intent.status = 'sent';
    intent.confirmationId = confirmation.confirmationId;
    intent.confirmedAt = confirmation.confirmedAt;
    intent.lastError = undefined;
    intent.lastSuccessAt = confirmation.confirmedAt;
    intent.recoverable = false;
    if ((intent.attemptCount ?? 0) > 1) {
      intent.lastRecoveredAt = intent.lastSuccessAt;
      lastRecoveryAt = intent.lastSuccessAt;
    }
  }

  function markDispatchFailure(
    intent: {
      status: 'queued' | 'sent' | 'failed';
      lastError?: string;
      lastFailureAt?: string;
      recoverable?: boolean;
    },
    error: unknown,
    fallbackCode: string
  ) {
    intent.status = 'failed';
    intent.lastError = error instanceof Error ? error.message : fallbackCode;
    intent.lastFailureAt = isoNow();
    intent.recoverable = true;
    lastRecoveryError = intent.lastError;
  }

  async function dispatchMirrorIntent(intent: PrivateMirrorIntentV1) {
    markAttempt(intent);
    try {
      const confirmation = (await options.onMirrorIntentQueued?.(intent)) ?? undefined;
      markDispatchSuccess(intent, confirmation);
    } catch (error) {
      markDispatchFailure(intent, error, 'mirror_dispatch_failed');
    }
    await persistStateSnapshot();
  }

  async function dispatchRiskIntent(intent: PrivateRiskIntentV1) {
    markAttempt(intent);
    try {
      const confirmation = (await options.onRiskIntentQueued?.(intent)) ?? undefined;
      markDispatchSuccess(intent, confirmation);
    } catch (error) {
      markDispatchFailure(intent, error, 'risk_dispatch_failed');
    }
    await persistStateSnapshot();
  }

  async function dispatchNotificationIntent(intent: PrivateNotificationIntentV1) {
    markAttempt(intent);
    try {
      const confirmation = (await options.onNotificationIntentQueued?.(intent)) ?? undefined;
      markDispatchSuccess(intent, confirmation);
    } catch (error) {
      markDispatchFailure(intent, error, 'notification_dispatch_failed');
    }
    await persistStateSnapshot();
  }

  async function flushPendingIntents(): Promise<PrivateModeFlushResult> {
    if (runtimeMode !== 'private') {
      await persistStateSnapshot();
      return {
        attempted: 0,
        sent: 0,
        failed: 0,
        recovered: 0,
        recoverable: 0,
        pending: countPending(mirrorIntents) + countPending(riskIntents) + countPending(notificationIntents)
      };
    }

    if (inflightFlush) {
      return inflightFlush;
    }

    inflightFlush = (async () => {
      const result: PrivateModeFlushResult = {
        attempted: 0,
        sent: 0,
        failed: 0,
        recovered: 0,
        recoverable: 0,
        pending: 0
      };

      const runDispatch = async <
        T extends {
          status: 'queued' | 'sent' | 'failed';
          recoverable?: boolean;
          attemptCount?: number;
          lastError?: string;
        }
      >(
        intents: T[],
        dispatcher: (intent: T) => Promise<void>
      ) => {
        for (const intent of intents) {
          const candidate = intent as { status: 'queued' | 'sent' | 'failed'; recoverable?: boolean; confirmedAt?: string };
          if (candidate.confirmedAt) {
            continue;
          }
          if (
            candidate.status !== 'queued' &&
            candidate.status !== 'sent' &&
            !(candidate.status === 'failed' && candidate.recoverable)
          ) {
            continue;
          }

          const recovering = candidate.status === 'failed' && candidate.recoverable;
          result.attempted += 1;
          await dispatcher(intent);

          if ((intent as { status: 'queued' | 'sent' | 'failed' }).status === 'sent') {
            result.sent += 1;
            if (recovering) {
              result.recovered += 1;
            }
            continue;
          }

          result.failed += 1;
          result.lastError = result.lastError ?? intent.lastError;
        }
      };

      await runDispatch(mirrorIntents, dispatchMirrorIntent);
      await runDispatch(riskIntents, dispatchRiskIntent);
      await runDispatch(notificationIntents, dispatchNotificationIntent);

      result.recoverable =
        countRecoverable(mirrorIntents) + countRecoverable(riskIntents) + countRecoverable(notificationIntents);
      result.pending = countPending(mirrorIntents) + countPending(riskIntents) + countPending(notificationIntents);
      lastDispatchFlushAt = isoNow();
      await persistStateSnapshot();
      return result;
    })();

    try {
      return await inflightFlush;
    } finally {
      inflightFlush = null;
    }
  }

  async function enqueueRiskIntent(
    event: ConversationEventV1,
    severity: PrivateRiskSeverityV1,
    ruleId?: string,
    notify = false,
    notificationKind: PrivateNotificationIntentV1['kind'] = 'risk_alert'
  ) {
    const riskIntent: PrivateRiskIntentV1 = {
      intentId: createIntentId('risk', event.eventId),
      eventId: event.eventId,
      conversationId: event.conversationId,
      severity,
      ruleId,
      createdAt: event.occurredAt,
      status: 'queued'
    };
    riskIntents.push(riskIntent);
    await persistStateSnapshot();
    await dispatchRiskIntent(riskIntent);

    if (notify && sendGatePolicy.notifyOnRisk) {
      const notificationIntent: PrivateNotificationIntentV1 = {
        intentId: createIntentId('notify', event.eventId),
        eventId: event.eventId,
        conversationId: event.conversationId,
        kind: notificationKind,
        createdAt: event.occurredAt,
        status: 'queued'
      };
      notificationIntents.push(notificationIntent);
      await persistStateSnapshot();
      await dispatchNotificationIntent(notificationIntent);
    }
  }

  function applyPolicy(policy?: PrivateSendGatePolicyV1) {
    if (policy) {
      sendGatePolicy = policy;
      policySource = 'service-context';
      return;
    }

    sendGatePolicy = localDefaultPolicy;
    policySource = 'local-default';
  }

  return {
    async ingest(event) {
      if (runtimeMode !== 'private') {
        return;
      }

      if ((options.mirrorConversationEvents ?? true) && MIRRORABLE_EVENT_TYPES.has(event.eventType)) {
        const mirrorIntent: PrivateMirrorIntentV1 = {
          intentId: createIntentId('mirror', event.eventId),
          eventId: event.eventId,
          conversationId: event.conversationId,
          platform: event.platform,
          accountId: event.accountId,
          createdAt: event.occurredAt,
          conversationEvent: event,
          status: 'queued'
        };
        mirrorIntents.push(mirrorIntent);
        await persistStateSnapshot();
        await dispatchMirrorIntent(mirrorIntent);
      }

      if (event.eventType === 'risk.hit') {
        const severity = normalizeRiskSeverity(event.payload.severity) ?? 'medium';
        await enqueueRiskIntent(
          event,
          severity,
          typeof event.payload.ruleId === 'string' ? event.payload.ruleId : undefined,
          true,
          'risk_alert'
        );
      }
    },
    async decideSendGate(event) {
      if (runtimeMode !== 'private') {
        return {
          allowed: true,
          mode: 'assist'
        };
      }

      if (event.eventType !== 'message.outgoing.draft' && event.eventType !== 'message.outgoing.preflight') {
        return {
          allowed: true,
          mode: sendGatePolicy.mode
        };
      }

      const translationStatus = typeof event.payload.translationStatus === 'string' ? event.payload.translationStatus : undefined;
      const translatedText = typeof event.payload.translatedText === 'string' ? event.payload.translatedText : undefined;
      const riskSeverity = normalizeRiskSeverity(event.payload.riskSeverity);

      if (sendGatePolicy.requireTranslationBeforeSend && (translationStatus === 'failed' || !translatedText)) {
        const decision = buildDecision('translation_required', '当前私有化策略要求翻译成功后再发送。');
        if (sendGatePolicy.notifyOnRisk) {
          const notificationIntent: PrivateNotificationIntentV1 = {
            intentId: createIntentId('notify', `${event.eventId}:translation_required`),
            eventId: event.eventId,
            conversationId: event.conversationId,
            kind: 'delivery_guard',
            createdAt: event.occurredAt,
            status: 'queued'
          };
          notificationIntents.push(notificationIntent);
          await persistStateSnapshot();
          await dispatchNotificationIntent(notificationIntent);
        }
        await persistStateSnapshot();
        return decision;
      }

      if (sendGatePolicy.blockOnHighRisk && (riskSeverity === 'high' || riskSeverity === 'critical')) {
        await enqueueRiskIntent(
          {
            ...event,
            eventId: `${event.eventId}:risk_blocked`
          },
          riskSeverity,
          typeof event.payload.ruleId === 'string' ? event.payload.ruleId : undefined,
          true,
          'risk_alert'
        );
        return buildDecision('high_risk_blocked', '当前消息命中高风险策略，已按私有化规则拦截。');
      }

      lastBlockedReason = undefined;
      await persistStateSnapshot();
      return {
        allowed: true,
        mode: sendGatePolicy.mode
      };
    },
    async flushPending() {
      return flushPendingIntents();
    },
    async applyServiceContext(context) {
      runtimeMode = resolveRuntimeModeFromContext(context);
      applyPolicy(context.privateModePolicy?.sendGate);
      serviceContext = {
        tenantId: context.tenantId,
        tenantSlug: context.tenantSlug,
        runtimeMode: context.runtimeMode,
        privateEnabled: context.privateEnabled,
        updatedAt: new Date().toISOString(),
        translationDefaultProvider: context.privateModePolicy?.translation?.defaultProvider,
        translationModeProviders: context.privateModePolicy?.translation?.modeProviders
      };
      serviceContextLastError = undefined;
      if (runtimeMode !== 'private') {
        lastBlockedReason = undefined;
        lastRecoveryError = undefined;
      }
      await persistStateSnapshot();
    },
    async recordServiceContextError(message) {
      serviceContextLastError = message;
      await persistStateSnapshot();
    },
    async snapshot() {
      return {
        runtimeMode,
        sendGatePolicy,
        policySource,
        durableOutboxEnabled,
        loadedFromPersistence,
        mirrorIntentCount: mirrorIntents.length,
        mirrorSentCount: mirrorIntents.filter((intent) => intent.status === 'sent').length,
        mirrorFailedCount: mirrorIntents.filter((intent) => intent.status === 'failed').length,
        riskIntentCount: riskIntents.length,
        riskSentCount: riskIntents.filter((intent) => intent.status === 'sent').length,
        riskFailedCount: riskIntents.filter((intent) => intent.status === 'failed').length,
        notificationIntentCount: notificationIntents.length,
        notificationSentCount: notificationIntents.filter((intent) => intent.status === 'sent').length,
        notificationFailedCount: notificationIntents.filter((intent) => intent.status === 'failed').length,
        pendingIntentCount: countPending(mirrorIntents) + countPending(riskIntents) + countPending(notificationIntents),
        recoverableIntentCount:
          countRecoverable(mirrorIntents) + countRecoverable(riskIntents) + countRecoverable(notificationIntents),
        strictBlockCount,
        lastStrictDecisionAt,
        lastDispatchFlushAt,
        lastRecoveryAt,
        lastRecoveryError,
        lastPersistedAt,
        lastPersistenceError,
        serviceContext,
        serviceContextLastError,
        lastMirrorIntent: mirrorIntents.at(-1),
        lastRiskIntent: riskIntents.at(-1),
        lastNotificationIntent: notificationIntents.at(-1),
        lastBlockedReason
      };
    }
  };
}
