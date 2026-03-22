import type { ConversationEventV1, SendGateDecisionV1 } from '@kt3/contracts';
import type {
  PrivateMirrorIntentV1,
  PrivateNotificationIntentV1,
  PrivateRiskIntentV1,
  PrivateRiskSeverityV1,
  PrivateRuntimeModeV1,
  PrivateSendGatePolicyV1
} from './models';

export interface PrivateModeSnapshot {
  runtimeMode: PrivateRuntimeModeV1;
  sendGatePolicy: PrivateSendGatePolicyV1;
  mirrorIntentCount: number;
  riskIntentCount: number;
  notificationIntentCount: number;
  lastMirrorIntent?: PrivateMirrorIntentV1;
  lastRiskIntent?: PrivateRiskIntentV1;
  lastNotificationIntent?: PrivateNotificationIntentV1;
  lastBlockedReason?: string;
}

export interface PrivateModeModule {
  ingest(event: ConversationEventV1): Promise<void>;
  decideSendGate(event: ConversationEventV1): Promise<SendGateDecisionV1>;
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
    if (options.sendGatePolicy.mode === 'strict') {
      return {
        allowed: false,
        mode: options.sendGatePolicy.mode,
        reasonCode,
        message
      };
    }

    return {
      allowed: true,
      mode: options.sendGatePolicy.mode,
      reasonCode,
      message
    };
  }

  return {
    async ingest(event) {
      if (options.runtimeMode !== 'private') {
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
          status: 'queued'
        };
        mirrorIntents.push(mirrorIntent);
        await options.onMirrorIntentQueued?.(mirrorIntent);
      }

      if (event.eventType === 'risk.hit') {
        const severity = normalizeRiskSeverity(event.payload.severity) ?? 'medium';
        const riskIntent: PrivateRiskIntentV1 = {
          intentId: createIntentId('risk', event.eventId),
          eventId: event.eventId,
          conversationId: event.conversationId,
          severity,
          ruleId: typeof event.payload.ruleId === 'string' ? event.payload.ruleId : undefined,
          createdAt: event.occurredAt
        };
        riskIntents.push(riskIntent);
        await options.onRiskIntentQueued?.(riskIntent);

        if (options.sendGatePolicy.notifyOnRisk) {
          const notificationIntent: PrivateNotificationIntentV1 = {
            intentId: createIntentId('notify', event.eventId),
            eventId: event.eventId,
            conversationId: event.conversationId,
            kind: 'risk_alert',
            createdAt: event.occurredAt
          };
          notificationIntents.push(notificationIntent);
          await options.onNotificationIntentQueued?.(notificationIntent);
        }
      }
    },
    async decideSendGate(event) {
      if (options.runtimeMode !== 'private') {
        return {
          allowed: true,
          mode: 'assist'
        };
      }

      if (event.eventType !== 'message.outgoing.draft' && event.eventType !== 'message.outgoing.preflight') {
        return {
          allowed: true,
          mode: options.sendGatePolicy.mode
        };
      }

      const translationStatus = typeof event.payload.translationStatus === 'string' ? event.payload.translationStatus : undefined;
      const translatedText = typeof event.payload.translatedText === 'string' ? event.payload.translatedText : undefined;
      const riskSeverity = normalizeRiskSeverity(event.payload.riskSeverity);

      if (options.sendGatePolicy.requireTranslationBeforeSend && (translationStatus === 'failed' || !translatedText)) {
        return buildDecision('translation_required', '当前私有化策略要求翻译成功后再发送。');
      }

      if (options.sendGatePolicy.blockOnHighRisk && (riskSeverity === 'high' || riskSeverity === 'critical')) {
        return buildDecision('high_risk_blocked', '当前消息命中高风险策略，已按私有化规则拦截。');
      }

      lastBlockedReason = undefined;
      return {
        allowed: true,
        mode: options.sendGatePolicy.mode
      };
    },
    async snapshot() {
      return {
        runtimeMode: options.runtimeMode,
        sendGatePolicy: options.sendGatePolicy,
        mirrorIntentCount: mirrorIntents.length,
        riskIntentCount: riskIntents.length,
        notificationIntentCount: notificationIntents.length,
        lastMirrorIntent: mirrorIntents.at(-1),
        lastRiskIntent: riskIntents.at(-1),
        lastNotificationIntent: notificationIntents.at(-1),
        lastBlockedReason
      };
    }
  };
}
