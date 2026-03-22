import type { ConversationEventV1, PrivateSessionContextV1, SendGateDecisionV1 } from '@kt3/contracts';
import type {
  PrivateMirrorIntentV1,
  PrivateNotificationIntentV1,
  PrivatePolicySourceV1,
  PrivateRiskIntentV1,
  PrivateRiskSeverityV1,
  PrivateRuntimeModeV1,
  PrivateSendGatePolicyV1,
  PrivateServiceContextStateV1
} from './models';

export interface PrivateModeSnapshot {
  runtimeMode: PrivateRuntimeModeV1;
  sendGatePolicy: PrivateSendGatePolicyV1;
  policySource: PrivatePolicySourceV1;
  mirrorIntentCount: number;
  mirrorSentCount: number;
  mirrorFailedCount: number;
  riskIntentCount: number;
  riskSentCount: number;
  riskFailedCount: number;
  notificationIntentCount: number;
  notificationSentCount: number;
  notificationFailedCount: number;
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
  applyServiceContext(context: PrivateSessionContextV1): Promise<void>;
  recordServiceContextError(message: string): Promise<void>;
  snapshot(): Promise<PrivateModeSnapshot>;
}

export interface PrivateModeModuleOptions {
  runtimeMode: PrivateRuntimeModeV1;
  sendGatePolicy: PrivateSendGatePolicyV1;
  onMirrorIntentQueued?: (intent: PrivateMirrorIntentV1) => Promise<void> | void;
  onRiskIntentQueued?: (intent: PrivateRiskIntentV1) => Promise<void> | void;
  onNotificationIntentQueued?: (intent: PrivateNotificationIntentV1) => Promise<void> | void;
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
  let serviceContext: PrivateServiceContextStateV1 | undefined;
  let serviceContextLastError: string | undefined;
  let lastBlockedReason: string | undefined;

  function createIntentId(prefix: string, eventId: string) {
    return `${prefix}:${eventId}`;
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

  async function dispatchMirrorIntent(intent: PrivateMirrorIntentV1) {
    try {
      await options.onMirrorIntentQueued?.(intent);
      intent.status = 'sent';
      intent.lastError = undefined;
    } catch (error) {
      intent.status = 'failed';
      intent.lastError = error instanceof Error ? error.message : 'mirror_dispatch_failed';
    }
  }

  async function dispatchRiskIntent(intent: PrivateRiskIntentV1) {
    try {
      await options.onRiskIntentQueued?.(intent);
      intent.status = 'sent';
      intent.lastError = undefined;
    } catch (error) {
      intent.status = 'failed';
      intent.lastError = error instanceof Error ? error.message : 'risk_dispatch_failed';
    }
  }

  async function dispatchNotificationIntent(intent: PrivateNotificationIntentV1) {
    try {
      await options.onNotificationIntentQueued?.(intent);
      intent.status = 'sent';
      intent.lastError = undefined;
    } catch (error) {
      intent.status = 'failed';
      intent.lastError = error instanceof Error ? error.message : 'notification_dispatch_failed';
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

      if (MIRRORABLE_EVENT_TYPES.has(event.eventType)) {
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
          await dispatchNotificationIntent(notificationIntent);
        }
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
      return {
        allowed: true,
        mode: sendGatePolicy.mode
      };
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
      }
    },
    async recordServiceContextError(message) {
      serviceContextLastError = message;
    },
    async snapshot() {
      return {
        runtimeMode,
        sendGatePolicy,
        policySource,
        mirrorIntentCount: mirrorIntents.length,
        mirrorSentCount: mirrorIntents.filter((intent) => intent.status === 'sent').length,
        mirrorFailedCount: mirrorIntents.filter((intent) => intent.status === 'failed').length,
        riskIntentCount: riskIntents.length,
        riskSentCount: riskIntents.filter((intent) => intent.status === 'sent').length,
        riskFailedCount: riskIntents.filter((intent) => intent.status === 'failed').length,
        notificationIntentCount: notificationIntents.length,
        notificationSentCount: notificationIntents.filter((intent) => intent.status === 'sent').length,
        notificationFailedCount: notificationIntents.filter((intent) => intent.status === 'failed').length,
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
