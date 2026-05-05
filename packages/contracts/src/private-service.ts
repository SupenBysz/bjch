import type { ConversationEventV1 } from './conversation-event';
import type { RiskParticipantIdentityV1 } from './risk-participant-identity';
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
  mirrorBaseUrl?: string;
  privacyApiPrefix?: string;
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

export interface PrivateRiskEvaluateHitV1 {
  id: string;
  ruleId?: string;
  ruleName: string;
  ruleType: string;
  actionType: string;
  matchSource: string;
  matchedText: string;
  matchedKeywords: string[];
  severity: string;
  status: string;
  createdAt: string;
}

export interface PrivateRiskEvaluateDecisionV1 {
  allowed: boolean;
  mode: SendGateModeV1;
  action: 'allow' | 'block' | 'warn' | 'review' | 'record';
  maxSeverity?: string;
  reasonCode?: string;
  message?: string;
}

export interface PrivateRiskEvaluateRequestV1 {
  evaluationId?: string;
  memberId?: string;
  tenantId?: string;
  deviceId?: string;
  platform?: string;
  app?: string;
  account?: string;
  accountId?: string;
  accountIdentity?: RiskParticipantIdentityV1;
  target?: string;
  conversationId?: string;
  conversationTitle?: string;
  customerIdentity?: RiskParticipantIdentityV1;
  conversationLabel?: string;
  direction?: 'incoming' | 'outgoing' | string;
  eventType?: ConversationEventV1['eventType'] | string;
  messageId?: string;
  clientMessageId?: string;
  sourceText?: string;
  originalText?: string;
  messageText?: string;
  translatedText?: string;
  translatedTextPreview?: string;
  summary?: string;
  occurredAt?: string;
  payload?: Record<string, unknown>;
}

export interface PrivateRiskEvaluateResultV1 {
  evaluationId: string;
  decision: PrivateRiskEvaluateDecisionV1;
  hits: PrivateRiskEvaluateHitV1[];
  source: string;
  evaluatedAt: string;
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
