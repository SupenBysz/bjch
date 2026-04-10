import type { ConversationEventV1 } from './conversation-event';
import type { SendGateModeV1 } from './send-gate';
import type { TranslationModeV1, TranslationProviderIdV1 } from './translation';

export interface PrivateSendGatePolicyV1 {
  mode: SendGateModeV1;
  requireTranslationBeforeSend: boolean;
  blockOnHighRisk: boolean;
  notifyOnRisk: boolean;
}

export interface PrivateTranslationPolicyV1 {
  defaultProvider?: TranslationProviderIdV1;
  selectedPrimaryProvider?: TranslationProviderIdV1;
  remoteFallbackProvider?: TranslationProviderIdV1;
  remoteFallbackEnabled?: boolean;
  modeProviders?: Partial<Record<TranslationModeV1, TranslationProviderIdV1>>;
}

export interface PrivateSessionPolicyV1 {
  sendGate?: PrivateSendGatePolicyV1;
  translation?: PrivateTranslationPolicyV1;
}

export interface PrivateSessionContextV1 {
  tenantId: string;
  tenantSlug: string;
  runtimeMode: 'official' | 'private';
  privateEnabled: boolean;
  privateModePolicy?: PrivateSessionPolicyV1;
}

export interface ConversationEventBatchV1 {
  deviceId: string;
  events: ConversationEventV1[];
}

export interface ConversationEventBatchResultV1 {
  accepted: boolean;
  acceptedCount: number;
  rejectedCount: number;
}

export type PrivateRiskSeverityV1 = 'low' | 'medium' | 'high' | 'critical';

export type PrivateNotificationKindV1 = 'risk_alert' | 'delivery_guard';

export interface PrivateRiskIntentDispatchItemV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  severity: PrivateRiskSeverityV1;
  ruleId?: string;
  createdAt: string;
}

export interface PrivateRiskIntentDispatchBatchV1 {
  deviceId: string;
  intents: PrivateRiskIntentDispatchItemV1[];
}

export interface PrivateNotificationIntentDispatchItemV1 {
  intentId: string;
  eventId: string;
  conversationId: string;
  kind: PrivateNotificationKindV1;
  createdAt: string;
}

export interface PrivateNotificationIntentDispatchBatchV1 {
  deviceId: string;
  intents: PrivateNotificationIntentDispatchItemV1[];
}

export interface PrivateIntentDispatchResultV1 {
  accepted: boolean;
  acceptedCount: number;
  rejectedCount: number;
}
